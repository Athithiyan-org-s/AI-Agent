import SwiftUI

struct GeminiView: View {
    @Environment(\.scenePhase) private var scenePhase
    let api: NativeAPI
    let membership: Membership
    @State private var connection: GeminiConnection?
    @State private var history: [GeminiRun] = []
    @State private var key = ""
    @State private var prompt = ""
    @State private var consent = false
    @State private var pending: UUID?
    @State private var busy = false
    @State private var available = false
    @State private var notice = ""
    @State private var disconnect = false
    @State private var remove: GeminiRun?
    @State private var streamNotice = ""
    @State private var runAlerts = false
    private var watchedID: UUID? {
        scenePhase == .active && !busy ? history.first(where: { $0.active || $0.answer_state == "accounting_pending" })?.id : nil
    }

    var body: some View {
        Form {
            Section("Your Gemini connection") {
                Text("Your key is sent only to the configured secure server and is never stored on this device. Credential verification alone does not enable inference.").font(.footnote)
                if let connection {
                    Text(connection.state.replacingOccurrences(of: "_", with: " "))
                    Text(connection.model_id ?? "No model")
                    if membership.role == "owner" {
                        SecureField("Gemini API key", text: $key)
                            .textContentType(.password).textInputAutocapitalization(.never)
                            .autocorrectionDisabled().disabled(busy)
                        Button("Save or replace key") { Task { await saveKey() } }
                            .disabled(busy || !(16...4096).contains(key.utf8.count))
                        if connection.state != "disconnected" {
                            Button("Disconnect key", role: .destructive) { disconnect = true }.disabled(busy)
                        }
                    }
                } else { Text("Connection unavailable. Refresh to load it.") }
                Button("Refresh connection and history") { Task { await reload() } }.disabled(busy)
                if busy { ProgressView() }
                if !notice.isEmpty { Text(notice).font(.footnote) }
                if !streamNotice.isEmpty { Text(streamNotice).font(.caption) }
                RunNotificationControl(enabled:$runAlerts)
            }
            Section("Gemini chat") {
                Text("One explicitly authorized model. Answers remain private until an independent zero-cost receipt permits release. No paid fallback.").font(.footnote)
                if available && membership.role != "viewer" {
                    if let pending {
                        Text("Pending request: " + pending.uuidString).font(.caption)
                        Button("Read pending request") { Task { await resolvePending() } }.disabled(busy)
                    }
                    TextField("Prompt", text: $prompt, axis: .vertical).lineLimit(3...8)
                        .disabled(busy || pending != nil)
                        .onChange(of: prompt) { _, _ in consent = false }
                    Toggle("Send this prompt to Google Gemini", isOn: $consent).disabled(busy || pending != nil)
                    Button(pending == nil ? "Submit Gemini prompt" : "Retry same request ID") {
                        Task { await submit() }
                    }.disabled(busy || !consent || prompt.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || prompt.utf8.count > 4000)
                }
            }
            ForEach(history) { run in
                Section(run.state.replacingOccurrences(of: "_", with: " ")) {
                    Text(run.model_id).font(.caption)
                    Text(run.prompt)
                    if run.answer_state == "accounting_pending" { Text("Awaiting independent cost verification.").font(.footnote) }
                    if let answer = run.answer, let usage = run.usage {
                        Text(answer).textSelection(.enabled)
                        Text("\(usage.output_tokens) output tokens · independently verified zero cost").font(.caption)
                    }
                    if let error = run.error_code { Text(error).font(.caption) }
                    if run.active {
                        Button("Cancel run", role: .destructive) { Task { await change(run, forget: false) } }.disabled(busy)
                    } else {
                        Button("Forget run", role: .destructive) { remove = run }.disabled(busy)
                    }
                }
            }
        }.navigationTitle("Gemini")
        .task { await reload() }
        .task(id: watchedID) { await followRun() }
        .onDisappear { key = "" }
        .alert("Disconnect this Gemini key?", isPresented: $disconnect) {
            Button("Cancel", role: .cancel) {}
            Button("Disconnect", role: .destructive) { Task { await disconnectKey() } }
        } message: { Text("The connection is revoked on the server. Existing accounting evidence remains.") }
        .confirmationDialog("Forget this run?", isPresented: Binding(get: { remove != nil }, set: { if !$0 { remove = nil } })) {
            Button("Forget prompt and answer", role: .destructive) {
                if let run = remove { remove = nil; Task { await change(run, forget: true) } }
            }
            Button("Cancel", role: .cancel) { remove = nil }
        }
    }

    @MainActor private func followRun() async {
        guard let id = watchedID, let run = history.first(where: { $0.id == id }) else { return }
        streamNotice = "Following verified run snapshots."
        do {
            for _ in 0..<6 {
                try Task.checkCancellation()
                guard watchedID == id else { return }
                try await api.watchGeminiRun(workspace: membership.id, run: run) { row in
                    guard !busy, scenePhase == .active, !Task.isCancelled,
                          let index = history.firstIndex(where: { $0.id == row.id }) else { return }
                    let wasPending=history[index].active || history[index].answer_state == "accounting_pending"
                    history[index] = row
                    if !row.active && row.answer_state != "accounting_pending" {
                        streamNotice = "Run state updated: " + row.state
                        if wasPending && runAlerts { RunNotifications.post() }
                    }
                }
                if watchedID != id { return }
                try await Task.sleep(for: .milliseconds(500))
            }
            streamNotice = "Live update window ended. Refresh to follow again."
        } catch {
            if !Task.isCancelled { streamNotice = "Live updates unavailable. Refresh history." }
        }
    }

    @MainActor private func reload() async {
        busy = true
        streamNotice = ""
        defer { busy = false }
        connection = nil
        history = []
        available = false
        do { connection = try await api.geminiConnection(workspace: membership.id) }
        catch { notice = "Connection status unavailable." }
        do {
            history = try await api.geminiRuns(workspace: membership.id)
            available = true
            if let pending, history.contains(where: { $0.id == pending }) {
                self.pending = nil; prompt = ""; consent = false
            }
            notice = connection == nil ? "Connection status unavailable." : ""
        } catch { notice = "Gemini history unavailable. No automatic retry." }
    }

    @MainActor private func saveKey() async {
        guard let connection else { return }
        busy = true
        let value = key
        key = ""
        defer { busy = false }
        do { self.connection = try await api.saveGeminiConnection(workspace: membership.id, revision: connection.revision, key: value); notice = "Key saved; verification pending." }
        catch { self.connection = nil; notice = "Save outcome unavailable. Refresh status before changing the key again." }
    }

    @MainActor private func disconnectKey() async {
        guard let connection else { return }
        busy = true
        defer { busy = false }
        do { self.connection = try await api.disconnectGeminiConnection(workspace: membership.id, revision: connection.revision); notice = "Disconnected." }
        catch { self.connection = nil; notice = "Disconnect outcome unavailable. Refresh status." }
    }

    @MainActor private func submit() async {
        busy = true
        defer { busy = false }
        let id = pending ?? UUID()
        pending = id
        do {
            _ = try await api.submitGeminiRun(workspace: membership.id, id: id, prompt: prompt, consent: consent)
            pending = nil; prompt = ""; consent = false
            await reload()
        } catch { notice = "Outcome unavailable. Read the same request ID or explicitly retry that ID; do not create another run." }
    }

    @MainActor private func resolvePending() async {
        guard let pending else { return }
        busy = true
        defer { busy = false }
        do {
            _ = try await api.readGeminiRun(workspace: membership.id, id: pending)
            self.pending = nil; prompt = ""; consent = false
            await reload()
        } catch { notice = "The request could not be confirmed. It may still exist." }
    }

    @MainActor private func change(_ run: GeminiRun, forget: Bool) async {
        busy = true
        defer { busy = false }
        do {
            if forget { try await api.forgetGeminiRun(workspace: membership.id, id: run.id) }
            else { try await api.cancelGeminiRun(workspace: membership.id, id: run.id) }
            await reload()
        } catch { notice = "Action outcome unavailable. Refresh history." }
    }
}
