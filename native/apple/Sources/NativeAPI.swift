import Foundation
import Security

enum APIError: Error { case configuration, invalidResponse, denied, unavailable }

struct NativeSession: Codable {
    let access: String
    let refresh: String
    let expiresAt: Date
}
private struct TokenReply: Decodable {
    let access_token: String
    let refresh_token: String
    let expires_in: Int
}

struct Workspace: Codable, Identifiable, Hashable {
    let id: UUID
    let name: String
    let kind: String
}
struct Membership: Codable, Identifiable, Hashable {
    let workspace_id: UUID
    let role: String
    let status: String
    let workspaces: Workspace?
    var id: UUID { workspace_id }
}
private struct WorkspaceReply: Decodable { let workspaces: [Membership] }
struct ChatReply: Decodable { let text: String; let cost_status: String }

private enum SecureSession {
    static let base: [String: Any] = [
        kSecClass as String: kSecClassGenericPassword,
        kSecAttrService as String: "com.thinkframe.mobile.session",
        kSecAttrAccount as String: "current"
    ]
    static func read() throws -> NativeSession? {
        var query = base
        query[kSecReturnData as String] = true
        query[kSecMatchLimit as String] = kSecMatchLimitOne
        var item: CFTypeRef?
        let status = SecItemCopyMatching(query as CFDictionary, &item)
        if status == errSecItemNotFound { return nil }
        guard status == errSecSuccess, let data = item as? Data else { throw APIError.unavailable }
        return try JSONDecoder().decode(NativeSession.self, from: data)
    }
    static func save(_ session: NativeSession) throws {
        let data = try JSONEncoder().encode(session)
        let values: [String: Any] = [kSecValueData as String: data]
        let status = SecItemUpdate(base as CFDictionary, values as CFDictionary)
        if status == errSecItemNotFound {
            var item = base
            item[kSecValueData as String] = data
            item[kSecAttrAccessible as String] = kSecAttrAccessibleWhenUnlockedThisDeviceOnly
            guard SecItemAdd(item as CFDictionary, nil) == errSecSuccess else { throw APIError.unavailable }
        } else if status != errSecSuccess { throw APIError.unavailable }
    }
    static func clear() throws {
        let status = SecItemDelete(base as CFDictionary)
        guard status == errSecSuccess || status == errSecItemNotFound else { throw APIError.unavailable }
    }
}

private final class NoRedirect: NSObject, URLSessionTaskDelegate {
    func urlSession(_ session: URLSession, task: URLSessionTask,
                    willPerformHTTPRedirection response: HTTPURLResponse,
                    newRequest request: URLRequest,
                    completionHandler: @escaping (URLRequest?) -> Void) {
        completionHandler(nil)
    }
}

actor NativeAPI {
    private let delegate = NoRedirect()
    private lazy var http: URLSession = {
        let config = URLSessionConfiguration.ephemeral
        config.httpShouldSetCookies = false
        config.urlCache = nil
        config.timeoutIntervalForRequest = 75
        config.timeoutIntervalForResource = 80
        return URLSession(configuration: config, delegate: delegate, delegateQueue: nil)
    }()
    private var current: NativeSession?
    private func configured(_ key: String) throws -> String {
        guard let value = Bundle.main.object(forInfoDictionaryKey: key) as? String, !value.isEmpty else { throw APIError.configuration }
        return value
    }
    private func endpoint(_ config: String, path: String, query: [URLQueryItem] = []) throws -> URL {
        guard var url = URLComponents(string: try configured(config)),
              url.scheme == "https", url.host != nil, url.user == nil, url.password == nil,
              (url.path == "" || url.path == "/"), url.query == nil, url.fragment == nil else { throw APIError.configuration }
        url.path = path
        if !query.isEmpty { url.queryItems = query }
        guard let result = url.url else { throw APIError.configuration }
        return result
    }
    private func publicKey() throws -> String {
        let key = try configured("ThinkFrameSupabasePublicKey")
        // Only the modern publishable key is accepted by native clients.
        guard key.hasPrefix("sb_publishable_"), key.count <= 512, key.count > 15 else { throw APIError.configuration }
        return key
    }
    private func request(_ url: URL, method: String = "GET", bearer: String? = nil,
                         key: String? = nil, body: [String: Any]? = nil) async throws -> Data {
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData)
        request.httpMethod = method
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        if let bearer { request.setValue("Bearer " + bearer, forHTTPHeaderField: "Authorization") }
        if let key { request.setValue(key, forHTTPHeaderField: "apikey") }
        if let body {
            request.httpBody = try JSONSerialization.data(withJSONObject: body)
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        }
        let (bytes, response) = try await http.bytes(for: request)
        guard let status = (response as? HTTPURLResponse)?.statusCode else { throw APIError.invalidResponse }
        if status == 401 || status == 403 { throw APIError.denied }
        guard (200...299).contains(status) else { throw APIError.unavailable }
        var data = Data()
        for try await byte in bytes {
            guard data.count < 2_097_152 else { throw APIError.invalidResponse }
            data.append(byte)
        }
        return data
    }
    private func token(grant: String, body: [String: Any]) async throws {
        let url = try endpoint("ThinkFrameSupabaseOrigin", path: "/auth/v1/token",
                               query: [URLQueryItem(name: "grant_type", value: grant)])
        let data = try await request(url, method: "POST", key: publicKey(), body: body)
        let reply = try JSONDecoder().decode(TokenReply.self, from: data)
        func valid(_ value: String) -> Bool {
            !value.isEmpty && value.utf8.count <= 16384 && value.utf8.allSatisfy { (33...126).contains($0) }
        }
        guard valid(reply.access_token), valid(reply.refresh_token), (1...86400).contains(reply.expires_in) else { throw APIError.invalidResponse }
        let session = NativeSession(access: reply.access_token, refresh: reply.refresh_token,
                                    expiresAt: Date().addingTimeInterval(TimeInterval(reply.expires_in)))
        try SecureSession.save(session)
        current = session
    }
    func restore() throws -> Bool {
        current = try SecureSession.read()
        return current != nil
    }
    func signIn(email: String, password: String) async throws {
        guard !email.isEmpty, email.utf8.count <= 320, !password.isEmpty, password.utf8.count <= 1024 else { throw APIError.configuration }
        try await token(grant: "password", body: ["email": email, "password": password])
    }
    private func access() async throws -> String {
        guard let session = current else { throw APIError.denied }
        if session.expiresAt.timeIntervalSinceNow <= 60 {
            do { try await token(grant: "refresh_token", body: ["refresh_token": session.refresh]) }
            catch { current = nil; try? SecureSession.clear(); throw APIError.denied }
        }
        guard let access = current?.access else { throw APIError.denied }
        return access
    }
    func workspaces() async throws -> [Membership] {
        let data = try await request(endpoint("ThinkFrameAPIOrigin", path: "/v1/workspaces"), bearer: access())
        let rows = try JSONDecoder().decode(WorkspaceReply.self, from: data).workspaces
        guard rows.count <= 1000, Set(rows.map(\.id)).count == rows.count,
              rows.allSatisfy({ $0.status == "active" && ($0.workspaces == nil || $0.workspaces?.id == $0.id) }) else { throw APIError.invalidResponse }
        return rows
    }
    func localChat(workspace: UUID, prompt: String) async throws -> ChatReply {
        guard !prompt.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty, prompt.utf8.count <= 4096 else { throw APIError.configuration }
        let data = try await request(endpoint("ThinkFrameAPIOrigin", path: "/v1/local/chat"), method: "POST",
                                     bearer: access(), body: ["workspace_id": workspace.uuidString.lowercased(),
                                     "messages": [["role": "user", "content": prompt]], "max_output_tokens": 256])
        let result = try JSONDecoder().decode(ChatReply.self, from: data)
        guard result.cost_status == "local_no_provider_charge", result.text.utf8.count <= 32768 else { throw APIError.invalidResponse }
        return result
    }
    func signOut() async throws {
        let old = current
        current = nil
        try SecureSession.clear()
        if let old, let url = try? endpoint("ThinkFrameSupabaseOrigin", path: "/auth/v1/logout", query: [URLQueryItem(name: "scope", value: "local")]) {
            _ = try? await request(url, method: "POST", bearer: old.access, key: publicKey())
        }
    }
}
