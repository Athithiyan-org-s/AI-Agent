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
struct LocalCompletion: Decodable {
    let model: String
    let text: String
    let finish_reason: String
    let prompt_tokens: Int
    let completion_tokens: Int
    let cost_status: String
}

struct LocalRun: Decodable, Identifiable {
    let id: UUID
    let actor_id: UUID
    let resource_id: UUID
    let workspace_id: UUID
    let kind: String
    let state: String
    let mode: String
    let prompt: String
    let parent_id: UUID?
    let result: ChatReply?
    let error_code: String?
    var active: Bool { state == "queued" || state == "running" }
    func validate(workspace: UUID) throws {
        guard id == resource_id, workspace_id == workspace, kind == "local_chat",
              ["chat","team"].contains(mode),
              ["queued","running","succeeded","failed","cancelled","reconciliation_required"].contains(state),
              prompt.utf8.count <= 4000,
              (state == "succeeded") == (result != nil),
              result.map({ $0.cost_status == "local_no_provider_charge" && $0.text.utf8.count <= 12000 }) ?? true
        else { throw APIError.invalidResponse }
    }
}
struct GeminiConnection: Decodable {
    let state: String
    let revision: Int
    let model_id: String?
    let inference_enabled: Bool
    func validate() throws {
        guard ["disconnected","pending_verification","credential_verified","verification_expired"].contains(state),
              (0...2147483647).contains(revision), !inference_enabled,
              model_id.map({ $0.range(of: "^models/[a-zA-Z0-9._-]{1,193}$", options: .regularExpression) != nil }) ?? true
        else { throw APIError.invalidResponse }
    }
}
struct GeminiUsage: Decodable {
    let input_tokens: Int
    let output_tokens: Int
    let total_tokens: Int
    let cost_status: String
}
struct GeminiRun: Decodable, Identifiable {
    let id: UUID
    let actor_id: UUID
    let workspace_id: UUID
    let kind: String
    let state: String
    let prompt: String
    let model_id: String
    let max_output: Int
    let answer_state: String
    let answer: String?
    let usage: GeminiUsage?
    let error_code: String?
    var active: Bool { state == "queued" || state == "running" }
    func validate(workspace: UUID) throws {
        guard workspace_id == workspace, kind == "gemini_chat",
              ["queued","running","succeeded","failed","cancelled","reconciliation_required"].contains(state),
              ["not_available","accounting_pending","available"].contains(answer_state),
              (1...4000).contains(prompt.utf8.count), (1...512).contains(max_output),
              model_id.range(of: "^models/[a-zA-Z0-9._-]{1,193}$", options: .regularExpression) != nil
        else { throw APIError.invalidResponse }
        if answer_state == "available" {
            guard state == "succeeded", let answer, !answer.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
                  answer.utf8.count <= 12000, let usage, usage.cost_status == "zero_verified",
                  (0...1000000).contains(usage.input_tokens), (1...max_output).contains(usage.output_tokens),
                  (1...1000000).contains(usage.total_tokens),
                  usage.total_tokens >= usage.input_tokens + usage.output_tokens
            else { throw APIError.invalidResponse }
        } else {
            guard answer == nil, usage == nil, (state == "succeeded") == (answer_state == "accounting_pending")
            else { throw APIError.invalidResponse }
        }
    }
}

private struct CancelReply: Decodable { let status: String }
private struct ForgetReply: Decodable { let removed: Bool }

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
    private var unlockedDraft: DraftScope?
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
        unlockedDraft = nil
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
    private func localRunRequest(workspace: UUID, values: [String: Any]) async throws -> Data {
        var body = values
        body["workspace_id"] = workspace.uuidString.lowercased()
        return try await request(endpoint("ThinkFrameAPIOrigin", path: "/v1/local/runs"),
                                 method: "POST", bearer: access(), body: body)
    }
    func localRuns(workspace: UUID) async throws -> [LocalRun] {
        let data = try await localRunRequest(workspace: workspace, values: ["operation":"list"])
        let values = try JSONDecoder().decode([LocalRun].self, from: data)
        guard values.count <= 10, Set(values.map(\.id)).count == values.count else { throw APIError.invalidResponse }
        for row in values { try row.validate(workspace: workspace) }
        return values
    }
    func submitLocalRun(workspace: UUID, id: UUID, prompt: String, mode: String, parent: UUID?) async throws -> LocalRun {
        guard ["chat","team"].contains(mode), !prompt.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
              prompt.utf8.count <= (mode == "team" ? 2000 : 4000), mode == "chat" || parent == nil else { throw APIError.configuration }
        var body: [String: Any] = ["operation":"submit","id":id.uuidString.lowercased(),"mode":mode,"prompt":prompt,"max_output":256]
        if let parent { body["parent_id"] = parent.uuidString.lowercased() }
        let data = try await localRunRequest(workspace: workspace, values: body)
        let row = try JSONDecoder().decode(LocalRun.self, from: data)
        try row.validate(workspace: workspace)
        guard row.id == id, row.mode == mode, row.parent_id == parent, row.prompt == prompt else { throw APIError.invalidResponse }
        return row
    }
    func cancelLocalRun(workspace: UUID, id: UUID) async throws {
        let data = try await localRunRequest(workspace: workspace, values: ["operation":"cancel","id":id.uuidString.lowercased()])
        let status = try JSONDecoder().decode(CancelReply.self, from: data).status
        guard ["CANCEL_REQUESTED","CANCELLED","SUCCEEDED","FAILED","RECONCILIATION_REQUIRED"].contains(status) else { throw APIError.invalidResponse }
    }
    func forgetLocalRun(workspace: UUID, id: UUID) async throws {
        let data = try await localRunRequest(workspace: workspace, values: ["operation":"forget","id":id.uuidString.lowercased()])
        guard try JSONDecoder().decode(ForgetReply.self, from: data).removed else { throw APIError.invalidResponse }
    }
    private func geminiConnectionRequest(workspace: UUID, method: String = "GET", body: [String: Any]? = nil) async throws -> GeminiConnection {
        let path = "/v1/workspaces/" + workspace.uuidString.lowercased() + "/gemini-connection"
        let result = try JSONDecoder().decode(GeminiConnection.self, from: await request(
            endpoint("ThinkFrameAPIOrigin", path: path), method: method, bearer: access(), body: body))
        try result.validate()
        return result
    }
    func geminiConnection(workspace: UUID) async throws -> GeminiConnection {
        try await geminiConnectionRequest(workspace: workspace)
    }
    func saveGeminiConnection(workspace: UUID, revision: Int, key: String) async throws -> GeminiConnection {
        guard (0..<2147483647).contains(revision), (16...4096).contains(key.utf8.count),
              key.utf8.allSatisfy({ (33...126).contains($0) }) else { throw APIError.configuration }
        let result = try await geminiConnectionRequest(workspace: workspace, method: "PUT", body: ["revision":revision,"api_key":key])
        guard result.revision == revision + 1, result.state == "pending_verification" else { throw APIError.invalidResponse }
        return result
    }
    func disconnectGeminiConnection(workspace: UUID, revision: Int) async throws -> GeminiConnection {
        let result = try await geminiConnectionRequest(workspace: workspace, method: "DELETE", body: ["revision":revision])
        guard result.state == "disconnected" else { throw APIError.invalidResponse }
        return result
    }
    private func geminiRequest(workspace: UUID, values: [String: Any]) async throws -> Data {
        var body = values
        body["workspace_id"] = workspace.uuidString.lowercased()
        return try await request(endpoint("ThinkFrameAPIOrigin", path: "/v1/gemini/chats"),
                                 method: "POST", bearer: access(), body: body)
    }
    func geminiRuns(workspace: UUID) async throws -> [GeminiRun] {
        let result = try JSONDecoder().decode([GeminiRun].self, from: await geminiRequest(workspace: workspace, values: ["operation":"list"]))
        guard result.count <= 10, Set(result.map(\.id)).count == result.count else { throw APIError.invalidResponse }
        for row in result { try row.validate(workspace: workspace) }
        return result
    }
    func readGeminiRun(workspace: UUID, id: UUID) async throws -> GeminiRun {
        let row = try JSONDecoder().decode(GeminiRun.self, from: await geminiRequest(workspace: workspace, values: ["operation":"read","id":id.uuidString.lowercased()]))
        try row.validate(workspace: workspace)
        guard row.id == id else { throw APIError.invalidResponse }
        return row
    }
    func submitGeminiRun(workspace: UUID, id: UUID, prompt: String, consent: Bool) async throws -> GeminiRun {
        guard consent, !prompt.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
              (1...4000).contains(prompt.utf8.count) else { throw APIError.configuration }
        let row = try JSONDecoder().decode(GeminiRun.self, from: await geminiRequest(workspace: workspace,
            values: ["operation":"submit","id":id.uuidString.lowercased(),"prompt":prompt,"max_output":256,"consent":true]))
        try row.validate(workspace: workspace)
        guard row.id == id, row.prompt == prompt, row.max_output == 256 else { throw APIError.invalidResponse }
        return row
    }
    func cancelGeminiRun(workspace: UUID, id: UUID) async throws {
        let value = try JSONDecoder().decode(CancelReply.self, from: await geminiRequest(workspace: workspace,
            values: ["operation":"cancel","id":id.uuidString.lowercased()]))
        guard ["CANCEL_REQUESTED","CANCELLED","SUCCEEDED","FAILED","RECONCILIATION_REQUIRED"].contains(value.status) else { throw APIError.invalidResponse }
    }
    func forgetGeminiRun(workspace: UUID, id: UUID) async throws {
        let value = try JSONDecoder().decode(ForgetReply.self, from: await geminiRequest(workspace: workspace,
            values: ["operation":"forget","id":id.uuidString.lowercased()]))
        guard value.removed else { throw APIError.invalidResponse }
    }
    // This consumes the existing caller-bound snapshot stream. No token,
    // prompt, event payload or native credential is written to disk or logs.
    private func runEvents(path: String, workspace: UUID,
                           snapshot: (Data) async throws -> Bool) async throws {
        let url = try endpoint("ThinkFrameAPIOrigin", path: path,
                               query: [URLQueryItem(name: "workspace_id", value: workspace.uuidString.lowercased())])
        var req = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 35)
        req.setValue("Bearer " + (try await access()), forHTTPHeaderField: "Authorization")
        req.setValue("text/event-stream", forHTTPHeaderField: "Accept")
        req.setValue("identity", forHTTPHeaderField: "Accept-Encoding")
        let (bytes, response) = try await http.bytes(for: req)
        guard let response = response as? HTTPURLResponse else { throw APIError.invalidResponse }
        if response.statusCode == 401 || response.statusCode == 403 { throw APIError.denied }
        guard response.statusCode == 200,
              response.mimeType?.lowercased() == "text/event-stream",
              (response.value(forHTTPHeaderField: "Content-Encoding") ?? "identity").lowercased() == "identity"
        else { throw APIError.unavailable }
        var line = Data()
        var data: Data?
        var event: String?
        var total = 0
        var count = 0
        var seen = false
        let deadline = ContinuousClock.now.advanced(by: .seconds(35))
        for try await byte in bytes {
            try Task.checkCancellation()
            total += 1
            guard total <= 4*1024*1024, ContinuousClock.now < deadline else { throw APIError.unavailable }
            if byte != 10 {
                guard line.count < 256*1024 else { throw APIError.invalidResponse }
                line.append(byte)
                continue
            }
            if line.last == 13 { line.removeLast() }
            if line.isEmpty {
                if let payload = data {
                    count += 1
                    guard count <= 64 else { throw APIError.invalidResponse }
                    switch event {
                    case nil:
                        seen = true
                        if try await snapshot(payload) { return }
                    case "reconnect":
                        guard seen, payload == Data("{}".utf8) else { throw APIError.invalidResponse }
                        return
                    case "unavailable":
                        throw APIError.denied
                    default: throw APIError.invalidResponse
                    }
                } else if event != nil { throw APIError.invalidResponse }
                data = nil; event = nil
            } else if line.starts(with: Data("data: ".utf8)) {
                guard data == nil else { throw APIError.invalidResponse }
                data = Data(line.dropFirst(6))
            } else if line.starts(with: Data("event: ".utf8)) {
                guard event == nil, let name = String(data: line.dropFirst(7), encoding: .utf8),
                      ["reconnect","unavailable"].contains(name) else { throw APIError.invalidResponse }
                event = name
            } else if line != Data(": heartbeat".utf8) { throw APIError.invalidResponse }
            line.removeAll(keepingCapacity: true)
        }
        guard seen, line.isEmpty, data == nil, event == nil else { throw APIError.unavailable }
    }

    func watchLocalRun(workspace: UUID, run: LocalRun,
                       onSnapshot: @MainActor @Sendable (LocalRun) -> Void) async throws {
        try await runEvents(path: "/v1/local/runs/" + run.id.uuidString.lowercased() + "/events", workspace: workspace) { payload in
            let row = try JSONDecoder().decode(LocalRun.self, from: payload)
            try row.validate(workspace: workspace)
            guard row.id == run.id, row.actor_id == run.actor_id, row.prompt == run.prompt,
                  row.mode == run.mode, row.parent_id == run.parent_id else { throw APIError.invalidResponse }
            try Task.checkCancellation()
            await onSnapshot(row)
            return !row.active
        }
    }
    func watchGeminiRun(workspace: UUID, run: GeminiRun,
                        onSnapshot: @MainActor @Sendable (GeminiRun) -> Void) async throws {
        try await runEvents(path: "/v1/gemini/chats/" + run.id.uuidString.lowercased() + "/events", workspace: workspace) { payload in
            let row = try JSONDecoder().decode(GeminiRun.self, from: payload)
            try row.validate(workspace: workspace)
            guard row.id == run.id, row.actor_id == run.actor_id, row.prompt == run.prompt,
                  row.model_id == run.model_id, row.max_output == run.max_output else { throw APIError.invalidResponse }
            try Task.checkCancellation()
            await onSnapshot(row)
            return !row.active && row.answer_state != "accounting_pending"
        }
    }
    func streamLocalChat(workspace: UUID, requestID: UUID, prompt: String,
                         onText: @MainActor @Sendable (String) -> Void) async throws -> LocalCompletion {
        guard !prompt.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty,
              prompt.utf8.count <= 4096 else { throw APIError.configuration }
        let bearer = try await access()
        var req = URLRequest(url: try endpoint("ThinkFrameAPIOrigin",path:"/v1/local/chat-stream"),
                             cachePolicy:.reloadIgnoringLocalCacheData,timeoutInterval:75)
        req.httpMethod = "POST"
        req.setValue("Bearer "+bearer,forHTTPHeaderField:"Authorization")
        req.setValue("text/event-stream",forHTTPHeaderField:"Accept")
        req.setValue("identity",forHTTPHeaderField:"Accept-Encoding")
        req.setValue("application/json",forHTTPHeaderField:"Content-Type")
        req.httpBody = try JSONSerialization.data(withJSONObject:[
            "workspace_id":workspace.uuidString.lowercased(),"request_id":requestID.uuidString.lowercased(),
            "messages":[["role":"user","content":prompt]],"max_output_tokens":256])
        let (bytes,response) = try await http.bytes(for:req)
        guard let response = response as? HTTPURLResponse,response.statusCode == 200,
              response.mimeType?.lowercased() == "text/event-stream",
              (response.value(forHTTPHeaderField:"Content-Encoding") ?? "identity").lowercased() == "identity"
        else { throw APIError.unavailable }
        struct Delta: Decodable {
            let workspace_id: UUID; let request_id: UUID; let sequence: Int; let text: String
        }
        struct Complete: Decodable {
            let workspace_id: UUID; let request_id: UUID; let sequence: Int; let result: LocalCompletion
        }
        var line=Data()
        var event:String?
        var data:Data?
        var output=""
        var outputBytes=0
        var sequence=0
        var total=0
        let deadline=ContinuousClock.now.advanced(by:.seconds(78))
        let decoder=JSONDecoder()
        for try await byte in bytes {
            try Task.checkCancellation()
            guard current?.access == bearer else { throw APIError.denied }
            total+=1
            guard total<=1024*1024,ContinuousClock.now<deadline else { throw APIError.unavailable }
            if byte != 10 {
                guard line.count<256*1024 else { throw APIError.invalidResponse }
                line.append(byte);continue
            }
            if line.last==13 {line.removeLast()}
            if line.isEmpty {
                guard let payload=data,let name=event else {throw APIError.invalidResponse}
                sequence+=1
                guard sequence<=2049 else {throw APIError.invalidResponse}
                if name=="delta" {
                    let value=try decoder.decode(Delta.self,from:payload)
                    guard value.workspace_id==workspace,value.request_id==requestID,value.sequence==sequence,
                          !value.text.isEmpty else {throw APIError.invalidResponse}
                    outputBytes+=value.text.utf8.count
                    guard outputBytes<=32768 else {throw APIError.invalidResponse}
                    output+=value.text
                    try Task.checkCancellation()
                    await onText(output)
                }else if name=="complete" {
                    let value=try decoder.decode(Complete.self,from:payload)
                    let result=value.result
                    guard value.workspace_id==workspace,value.request_id==requestID,value.sequence==sequence,
                          result.model=="thinkframe-local",result.cost_status=="local_no_provider_charge",
                          ["stop","length"].contains(result.finish_reason),
                          result.text==output,!output.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty,
                          (1...256).contains(result.completion_tokens),(1...4096).contains(result.prompt_tokens),
                          result.prompt_tokens+result.completion_tokens<=4096
                    else {throw APIError.invalidResponse}
                    try Task.checkCancellation()
                    return result
                }else {throw APIError.unavailable}
                data=nil;event=nil
            }else if line.starts(with:Data("event: ".utf8)) {
                guard event==nil,let value=String(data:line.dropFirst(7),encoding:.utf8),
                      ["delta","complete","unavailable"].contains(value) else {throw APIError.invalidResponse}
                event=value
            }else if line.starts(with:Data("data: ".utf8)) {
                guard data==nil else {throw APIError.invalidResponse}
                data=Data(line.dropFirst(6))
            }else {throw APIError.invalidResponse}
            line.removeAll(keepingCapacity:true)
        }
        throw APIError.unavailable
    }

    private func approvalRequest(workspace: UUID, values: [String: Any]) async throws -> Data {
        var body = values
        body["workspace_id"] = workspace.uuidString.lowercased()
        return try await request(endpoint("ThinkFrameAPIOrigin", path: "/v1/approvals"),
                                 method: "POST", bearer: access(), body: body)
    }
    func approvalIdentity() async throws -> UUID {
        struct Identity: Decodable { let id: UUID }
        return try JSONDecoder().decode(Identity.self, from: await request(
            endpoint("ThinkFrameSupabaseOrigin", path: "/auth/v1/user"), bearer: access(), key: publicKey())).id
    }
    func approvals(workspace: UUID) async throws -> [ShareApproval] {
        let rows = try JSONDecoder().decode([ShareApproval].self, from: await approvalRequest(workspace: workspace, values: ["operation":"list"]))
        guard rows.count <= 50, Set(rows.map(\.id)).count == rows.count else { throw APIError.invalidResponse }
        for row in rows { try row.validate(workspace: workspace) }
        return rows
    }
    func requestShare(workspace: UUID, id: UUID, document: UUID, actor: UUID) async throws -> ShareApproval {
        let row = try JSONDecoder().decode(ShareApproval.self, from: await approvalRequest(workspace: workspace, values: [
            "operation":"request","id":id.uuidString.lowercased(),"document_id":document.uuidString.lowercased()]))
        try row.validate(workspace: workspace)
        guard row.id == id, row.document_id == document, row.requester_id == actor else { throw APIError.invalidResponse }
        return row
    }
    func changeShare(workspace: UUID, item: ShareApproval, action: String, actor: UUID) async throws -> ShareApproval {
        try item.validate(workspace: workspace)
        guard ["approve","reject","revoke","execute"].contains(action) else { throw APIError.configuration }
        let row = try JSONDecoder().decode(ShareApproval.self, from: await approvalRequest(workspace: workspace, values: [
            "operation":action,"id":item.id.uuidString.lowercased(),"content_digest":item.content_digest]))
        try row.validate(workspace: workspace)
        guard row.id == item.id, row.content_digest == item.content_digest, row.document_id == item.document_id,
            row.requester_id == item.requester_id,
            (["approve","reject"].contains(action) ? row.reviewer_id == actor && row.requester_id != actor : row.requester_id == actor)
        else { throw APIError.invalidResponse }
        return row
    }
    func unlockDraft(workspace: UUID) async throws -> String? {
        unlockedDraft = nil
        let bearer = try await access()
        struct Identity: Decodable { let id: UUID }
        let identityURL = try endpoint("ThinkFrameSupabaseOrigin", path: "/auth/v1/user")
        let apiURL = try endpoint("ThinkFrameAPIOrigin", path: "/v1/workspaces")
        let identity = try JSONDecoder().decode(Identity.self, from: await request(identityURL, bearer: bearer, key: publicKey()))
        let members = try JSONDecoder().decode(WorkspaceReply.self, from: await request(apiURL,bearer: bearer)).workspaces
        guard current?.access == bearer, members.count <= 1000,
              Set(members.map(\.id)).count == members.count,
              let membership = members.first(where: { $0.id == workspace && $0.status == "active" }),
              ["owner","admin","manager","member"].contains(membership.role),
              membership.workspaces == nil || membership.workspaces?.id == workspace else { throw APIError.denied }
        let scope = DraftScope(actor: identity.id, workspace: workspace, apiOrigin: apiURL.absoluteString, identityOrigin: identityURL.absoluteString)
        let draft = try DeviceDraftStore.load(scope: scope)
        unlockedDraft = scope
        return draft
    }
    func saveDraft(workspace: UUID,text: String) throws {
        guard current != nil, let scope = unlockedDraft, scope.workspace == workspace else { throw APIError.denied }
        try DeviceDraftStore.save(scope: scope,text: text)
    }
    func clearDraft(workspace: UUID) throws {
        guard current != nil, let scope = unlockedDraft, scope.workspace == workspace else { throw APIError.denied }
        try DeviceDraftStore.clear(scope: scope)
    }
    func signOut() async throws {
        let old = current
        current = nil
        unlockedDraft = nil
        try SecureSession.clear()
        try DeviceDraftStore.clearAll()
        if let old, let url = try? endpoint("ThinkFrameSupabaseOrigin", path: "/auth/v1/logout", query: [URLQueryItem(name: "scope", value: "local")]) {
            _ = try? await request(url, method: "POST", bearer: old.access, key: publicKey())
        }
    }
}
