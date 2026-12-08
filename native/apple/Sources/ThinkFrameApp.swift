import SwiftUI

@main
struct ThinkFrameApp: App {
    @UIApplicationDelegateAdaptor(RunNotificationDelegate.self) private var notificationDelegate
    var body: some Scene { WindowGroup { RootView() } }
}

struct RootView: View {
    @State private var api = NativeAPI()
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
        RunNotifications.clear()
        do { try await api.signOut(); signedIn = false; memberships = []; message = "Signed out on this device." }
        catch { message = "Secure sign-out could not be completed." }
    }
}

struct WorkspaceView: View {
    @Environment(\.scenePhase) private var scenePhase
    let api: NativeAPI
    let membership: Membership
    @State private var prompt = ""
    @State private var answer = ""
    @State private var busy = false
    @State private var liveID: UUID?
    @State private var liveNotice = ""
    var body: some View {
        Form {
            Section("Workspace") {
                Text(membership.workspaces?.name ?? "Workspace")
                Text("Role: " + membership.role)
            }
            if membership.workspaces?.kind == "organization" {
                Section("Organization sharing") {
                    NavigationLink("Approvals") { ApprovalView(api: api, membership: membership) }
                }
            }
            Section("Gemini") {
                NavigationLink("Connection and chat") { GeminiView(api: api, membership: membership) }
            }
            Section("Saved local AI") {
                NavigationLink("Chat and team runs") { LocalRunsView(api: api, membership: membership) }
            }
            Section("Private device draft") {
                if membership.role != "viewer" {
                    NavigationLink("Open local draft") { DraftView(api: api,membership: membership) { value in prompt = value; answer = "" } }
                }
            }
            Section("Local AI (optional)") {
                Text("Uses the approved local model only. Hosted Gemini is not invoked.").font(.footnote)
                TextField("Message", text: $prompt, axis: .vertical).lineLimit(3...8).disabled(busy)
                Button("Send to local model") {
                    Task {
                        busy = true; answer = ""; liveNotice = ""
                        defer { busy = false }
                        do { answer = try await api.localChat(workspace: membership.id, prompt: prompt).text }
                        catch { answer = "Local AI unavailable or access denied." }
                    }
                }.disabled(busy || prompt.isEmpty || prompt.utf8.count > 4096 || membership.role == "viewer")
                Button("Start live local response") {
                    guard liveID == nil,!busy else { return }
                    busy=true;answer="";liveNotice="Receiving live local text."
                    liveID=UUID()
                }.disabled(busy || scenePhase != .active || prompt.trimmingCharacters(in:.whitespacesAndNewlines).isEmpty || prompt.utf8.count>4096 || membership.role=="viewer")
                if liveID != nil {
                    Button("Cancel streaming",role:.destructive) { cancelStream() }
                }
                if !liveNotice.isEmpty {Text(liveNotice).font(.caption)}
                if busy { ProgressView() }
                if !answer.isEmpty { Text(answer).textSelection(.enabled) }
            }
        }.navigationTitle(membership.workspaces?.name ?? "Workspace")
        .task(id:liveID) { await followLocalText() }
        .onDisappear { if liveID != nil {cancelStream()} }
        .onChange(of:scenePhase) { _,phase in if phase != .active && liveID != nil {cancelStream()} }
    }

    @MainActor private func cancelStream() {
        liveID=nil;busy=false;answer=""
        liveNotice="Live request cancelled. No automatic retry."
    }
    @MainActor private func followLocalText() async {
        guard let id=liveID else {return}
        let submitted=prompt
        do {
            let result=try await api.streamLocalChat(workspace:membership.id,requestID:id,prompt:submitted){text in
                guard liveID==id,scenePhase == .active,!Task.isCancelled else {return}
                answer=text
            }
            try Task.checkCancellation()
            if liveID==id {
                answer=result.text
                liveNotice="Complete. "+String(result.completion_tokens)+" output tokens. No hosted provider charge."
            }
        }catch{
            if liveID==id {
                answer=""
                liveNotice=Task.isCancelled ? "Stream cancelled." : "Local stream interrupted. No automatic retry."
            }
        }
        if liveID==id {liveID=nil;busy=false}
    }
}

struct LocalRunsView: View {
    @Environment(\.scenePhase) private var scenePhase
    let api: NativeAPI
    let membership: Membership
    @State private var history: [LocalRun] = []
    @State private var prompt = ""
    @State private var mode = "chat"
    @State private var parent: UUID?
    @State private var pendingID = UUID()
    @State private var busy = false
    @State private var notice = ""
    @State private var remove: LocalRun?
    @State private var available = false
    @State private var streamNotice = ""
    @State private var runAlerts = false
    private var watchedID: UUID? {
        scenePhase == .active && !busy ? history.first(where: { $0.active })?.id : nil
    }

    var body: some View {
        Form {
            Section("Local storage only") {
                Text("Requires the approved local database and model. Chat continuation uses the previous turn; team runs draft, review and finalize.").font(.footnote)
                Button("Refresh runs") { Task { await reload() } }.disabled(busy)
                if !notice.isEmpty { Text(notice).font(.footnote) }
                if !streamNotice.isEmpty { Text(streamNotice).font(.caption) }
                RunNotificationControl(enabled:$runAlerts)
                if busy { ProgressView() }
                if available && membership.role != "viewer" {
                    Picker("Mode", selection: $mode) { Text("Chat").tag("chat"); Text("Team").tag("team") }
                        .onChange(of: mode) { _, _ in parent = nil; pendingID = UUID() }
                    if let parent {
                        Text("Continuing: " + parent.uuidString)
                        Button("Start new conversation") { self.parent = nil; pendingID = UUID() }
                    }
                    TextField("Message", text: $prompt, axis: .vertical).lineLimit(3...8)
                        .onChange(of: prompt) { _, _ in pendingID = UUID() }
                    Button("Queue run") { Task { await submit() } }
                        .disabled(busy || prompt.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || prompt.utf8.count > (mode == "team" ? 2000 : 4000))
                }
            }
            ForEach(history) { run in
                Section(run.mode.capitalized + " · " + run.state) {
                    Text(run.prompt)
                    if let result = run.result { Text(result.text).textSelection(.enabled) }
                    if let error = run.error_code { Text(error).font(.caption) }
                    if run.active {
                        Button("Cancel run", role: .destructive) {
                            Task { await change(run, forget: false) }
                        }.disabled(busy)
                    } else {
                        if run.state == "succeeded" && run.mode == "chat" {
                            Button("Continue from this turn") { mode = "chat"; parent = run.id; pendingID = UUID() }.disabled(busy)
                        }
                        Button("Forget run", role: .destructive) { remove = run }.disabled(busy)
                    }
                }
            }
        }.navigationTitle("Local runs")
        .task { await reload() }
        .task(id: watchedID) { await followRun() }
        .alert("Forget this local run?", isPresented: Binding(get: { remove != nil }, set: { if !$0 { remove = nil } })) {
            Button("Cancel", role: .cancel) { remove = nil }
            Button("Forget", role: .destructive) {
                if let run = remove { remove = nil; Task { await change(run, forget: true) } }
            }
        } message: { Text("The saved prompt and result will be removed if the run has no active dependent work.") }
    }

    @MainActor private func followRun() async {
        guard let id = watchedID, let run = history.first(where: { $0.id == id }) else { return }
        streamNotice = "Following saved run updates."
        do {
            for _ in 0..<6 {
                try Task.checkCancellation()
                guard watchedID == id else { return }
                try await api.watchLocalRun(workspace: membership.id, run: run) { row in
                    guard !busy, scenePhase == .active, !Task.isCancelled,
                          let index = history.firstIndex(where: { $0.id == row.id }) else { return }
                    let wasActive=history[index].active
                    history[index] = row
                    if !row.active {
                        streamNotice = "Run state updated: " + row.state
                        if wasActive && runAlerts { RunNotifications.post() }
                    }
                }
                if watchedID != id { return }
                try await Task.sleep(for: .milliseconds(500))
            }
            streamNotice = "Live update window ended. Refresh to follow again."
        } catch {
            if !Task.isCancelled { streamNotice = "Live updates unavailable. Refresh runs." }
        }
    }

    @MainActor private func reload() async {
        busy = true
        streamNotice = ""
        defer { busy = false }
        do { history = try await api.localRuns(workspace: membership.id); available = true; notice = "" }
        catch { history = []; available = false; notice = "Saved local AI is unavailable or access was denied." }
    }
    @MainActor private func submit() async {
        busy = true
        defer { busy = false }
        do {
            _ = try await api.submitLocalRun(workspace: membership.id,id: pendingID,prompt: prompt,mode: mode,parent: parent)
            prompt = ""; parent = nil; pendingID = UUID()
            await reload()
        } catch { notice = "Run outcome unavailable. Refresh before changing or retrying the request." }
    }
    @MainActor private func change(_ run: LocalRun, forget: Bool) async {
        busy = true
        defer { busy = false }
        do {
            if forget { try await api.forgetLocalRun(workspace: membership.id,id: run.id) }
            else { try await api.cancelLocalRun(workspace: membership.id,id: run.id) }
            await reload()
        } catch { notice = "Action outcome unavailable. Refresh the run list." }
    }
}
