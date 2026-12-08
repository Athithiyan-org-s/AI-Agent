import SwiftUI

@main
struct ThinkFrameApp: App {
    var body: some Scene { WindowGroup { RootView() } }
}

struct RootView: View {
    private let api = NativeAPI()
    @State private var email = ""
    @State private var password = ""
    @State private var memberships: [Membership] = []
    @State private var signedIn = false
    @State private var busy = false
    @State private var message = ""

    var body: some View {
        NavigationStack {
            Group {
                if signedIn {
                    List {
                        if memberships.isEmpty { Text("No accessible workspaces.").foregroundStyle(.secondary) }
                        ForEach(memberships) { membership in
                            NavigationLink {
                                WorkspaceView(api: api, membership: membership)
                            } label: {
                                VStack(alignment: .leading) {
                                    Text(membership.workspaces?.name ?? "Workspace")
                                    Text(membership.role).font(.caption).foregroundStyle(.secondary)
                                }
                            }
                        }
                        Button("Refresh workspaces") { Task { await load() } }.disabled(busy)
                        Button("Sign out", role: .destructive) { Task { await logout() } }.disabled(busy)
                    }
                } else {
                    Form {
                        TextField("Email", text: $email).keyboardType(.emailAddress).textContentType(.emailAddress).textInputAutocapitalization(.never).autocorrectionDisabled()
                        SecureField("Password", text: $password).textContentType(.password)
                        Button("Sign in") { Task { await login() } }.disabled(busy || email.isEmpty || password.isEmpty)
                    }
                }
            }
            .navigationTitle("ThinkFrame")
            .safeAreaInset(edge: .bottom) {
                if busy { ProgressView().padding() }
                if !message.isEmpty { Text(message).font(.footnote).padding().accessibilityLabel(message) }
            }
        }
        .task {
            do { if try await api.restore() { signedIn = true; await load() } }
            catch { message = "Unable to restore the secure session." }
        }
    }
    @MainActor private func login() async {
        busy = true; message = ""
        defer { busy = false; password = "" }
        do { try await api.signIn(email: email, password: password); signedIn = true; await load() }
        catch { message = "Sign-in unavailable. Check your account and approved server configuration." }
    }
    @MainActor private func load() async {
        busy = true
        defer { busy = false }
        do { memberships = try await api.workspaces(); message = "" }
        catch { memberships = []; message = "Unable to load workspaces. Sign in again if the session has expired." }
    }
    @MainActor private func logout() async {
        busy = true
        defer { busy = false }
        do { try await api.signOut(); signedIn = false; memberships = []; message = "Signed out on this device." }
        catch { message = "Secure sign-out could not be completed." }
    }
}

struct WorkspaceView: View {
    let api: NativeAPI
    let membership: Membership
    @State private var prompt = ""
    @State private var answer = ""
    @State private var busy = false
    var body: some View {
        Form {
            Section("Workspace") {
                Text(membership.workspaces?.name ?? "Workspace")
                Text("Role: " + membership.role)
            }
            Section("Local AI (optional)") {
                Text("Uses the approved local model only. Hosted Gemini is not invoked.").font(.footnote)
                TextField("Message", text: $prompt, axis: .vertical).lineLimit(3...8)
                Button("Send to local model") {
                    Task {
                        busy = true; answer = ""
                        defer { busy = false }
                        do { answer = try await api.localChat(workspace: membership.id, prompt: prompt).text }
                        catch { answer = "Local AI unavailable or access denied." }
                    }
                }.disabled(busy || prompt.isEmpty || prompt.utf8.count > 4096 || membership.role == "viewer")
                if busy { ProgressView() }
                if !answer.isEmpty { Text(answer).textSelection(.enabled) }
            }
        }.navigationTitle(membership.workspaces?.name ?? "Workspace")
    }
}
