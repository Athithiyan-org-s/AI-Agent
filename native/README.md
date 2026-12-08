# Native clients (implementation candidate)

The three clients use the existing ThinkFrame application and versioned Python API rather than duplicating business rules. No store release, signing, platform build or device verification has been done.

- Desktop: from native/desktop use a separately resolved npm dependency installation and Tauri 2 CLI. Set THINKFRAME_DESKTOP_WEB_ORIGIN to the approved web origin. An explicit local preview can use http://127.0.0.1:8010 with THINKFRAME_DESKTOP_LOCAL_PREVIEW=true. The bundled TypeScript launcher exposes only workspace-origin/open commands; external web content has no remote IPC grant, cross-origin navigation or popup permission. File dialogs, notifications, updater signing, and secure local settings remain pending.
- Apple: use XcodeGen to generate the iOS 17+ project on a Mac, and operator-only Local.xcconfig with approved HTTPS API and Supabase origins and the Supabase publishable key. Keychain stores session tokens. No provider or service-role credentials.
- Android: use JDK 17, Android SDK 35 and Gradle 8.11.1 with the checked Gradle configuration. Supply thinkframeApiOrigin, thinkframeSupabaseOrigin and thinkframeSupabasePublicKey as local Gradle properties. Android Keystore AES-GCM protects session tokens; backup and cleartext are disabled.

Both mobile clients implement email/password sign-in, secure session restore/refresh, sign-out, workspace navigation and optional local text chat. They require a reachable owner-approved HTTPS gateway and the same Supabase project; the existing gateway is loopback-only and is not a public mobile endpoint. Native local chat is opt-in on the gateway and core, not Gemini or a hosted fallback. Full native history, approvals, push, file/voice permissions, offline drafts, accessibility acceptance, dependency lockfiles, platform packaging and signing remain outstanding. Do not publish or distribute unsigned/unverified clients.

Both mobile clients now provide explicit saved-local-chat and team-run submission, refresh, previous-turn continuation, cancellation and confirmed deletion. Existing direct local chat remains available independently. Durable prompts/results are restricted to the configured loopback database on the server; a reachable owner-approved HTTPS gateway is still required for device access. No silent fallback from an uncertain durable submit to direct chat.

### Gemini native integration

SwiftUI and Jetpack Compose expose masked owner-only key submission/rotation and confirmed disconnect, caller-scoped Gemini submission with explicit prompt consent, history, cancellation, held-answer status and independently verified answer display. Key text is cleared from the form when submitted; never saved in local session storage. Uncertain submissions retain the same request ID while the screen is open. No automatic replay or local/paid fallback. Use the explicitly approved private HTTPS device gateway and a trusted device certificate. Connection and chat flags default off. Builds, device acceptance and hosted provisioning remain separate.

### Desktop local draft file chooser

The bundled TypeScript launcher now exposes a user-selected system file
chooser for bounded UTF-8 plain text, Markdown and CSV. It checks type, byte
limit and decoding, renders text without HTML interpretation, and supports
local editing, selection and clearing. No path is passed to the Rust bridge;
the draft stays in the launcher's memory, with no automatic clipboard,
network, remote IPC, persistence or workspace transfer. The user decides
whether to copy and paste into a workspace. OS/WebView file-dialog behavior
and packaging remain unverified. Signed updates and secure persistent
settings are not enabled; the approved origin remains operator-configured.

### Native run event transport

SwiftUI and Jetpack Compose now consume authenticated bounded SSE snapshots
from the existing Go/Python local and Gemini run endpoints while a relevant
screen is in the foreground. Each frame is bound to the original run,
workspace, actor and immutable prompt/model parameters. Gemini text and usage
remain subject to the existing verified-release contract. A bounded read-only
reconnect loop follows queued/running jobs and accounting-pending replies;
it never automatically submits or retries a mutation. Stream failure leaves
a manual refresh path. There are no background notification permissions or
push registrations. Native build, device and transport acceptance remain
separate; no manual verification was run.

### Device-only drafts

Both mobile clients now offer one explicitly saved, encrypted local text
draft with a seven-day access limit. The draft is bound to the verified
account, workspace, and configured API/identity origins; a fresh unlock
requires current writable membership. Apple uses a separate
ThisDeviceOnly Keychain item and Android uses a separate Keystore AES-GCM
key and private ciphertext preference. Saving requires confirmation that
the one device slot will be replaced. Explicit sign-out clears the draft.
Editing after unlock does not require a network connection. The system
file chooser grants access only to the selected UTF-8 text, Markdown or
CSV file (32 KiB maximum); the chosen OS document provider may itself
retrieve a cloud-backed file. The application does not upload selected
bytes. An explicit Use action copies a bounded draft into the local chat
form, which requires a separate Send action and server authorization.
There is no automatic Gemini transfer, offline execution, background
sync or attachment ingestion. Native OS behavior remains unverified.

### Desktop secure settings and signed releases

The launcher persists only bounded appearance preferences through the native
Windows Credential Manager, Apple Keychain or Linux Secret Service. There
is no plaintext fallback and no setting that can change the approved web
origin, credentials, or privacy policy. Linux requires its operating-system
Secret Service and build dependencies. These settings are per OS user.

Signed updates are an opt-in Rust Cargo feature (`signed-updates`). Ordinary
and debug builds do not offer update downloads. A release maintainer must
provide a reviewed static HTTPS manifest URL and the exact public signing
key using the build-time `THINKFRAME_UPDATE_MANIFEST` and
`THINKFRAME_UPDATE_PUBLIC_KEY` variables. Use a private release config
derived from `src-tauri/tauri.release.conf.example.json`, set the same public
key, enable signed updater artifacts, use a compatible pinned Rust toolchain
(1.94 or later for the selected plugin) and a Tauri CLI supporting
version-bound signatures. Keep private signing keys outside the repository;
no release keys, server or signing operation are provisioned here.

The native check reads a bounded manifest only on explicit user action.
It accepts a newer release only, does not follow redirects or proxies, and
requires the package URL to be on the approved release origin. Installation
requires a matching fresh offer, confirmation and closed workspace window.
The download is bounded to 256 MiB; the Tauri plugin verifies both the
artifact signature and the signed version before installing. The remote
workspace has no updater or secure-store capability. The release host must
serve the manifest and packages directly over HTTPS. No updates are checked
or installed automatically. Dependency resolution, platform packaging and
signing acceptance remain separate; no build was run.

### Direct native local token streams

The SwiftUI and Jetpack Compose clients now also expose an explicit
unsaved live local chat action using the versioned private HTTPS gateway
stream endpoint. It is separate from saved run updates and the ordinary
single-response local chat action. Native parsers bind each delta to the
submitted request and workspace, enforce byte/frame limits, and require
the complete result and token count to match the received text. The view
cancels on leaving the foreground or explicit cancellation, discards
incomplete output, and never retries a mutation or falls back to a hosted
provider. A blocked socket/GPU operation can take time to unwind; these
source changes are not native device or hardware acceptance.

### Local run alerts (Apple and Android)
Saved local and Gemini run screens now offer explicit, per-screen opt-in to
operating-system local notifications. Permission is requested only by the
user control. An authenticated transition observed in the open foreground
stream produces a generic alert, without workspace, user, run, prompt or
answer data. Gemini accounting-pending snapshots do not trigger a terminal
alert until the terminal update is released. No background watcher, external
push service, permission bypass, or automatic retry is added. Sign-out and
the disable control clear the local notification. OS/device acceptance
remains separate.
