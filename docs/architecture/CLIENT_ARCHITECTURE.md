# Client Architecture

Status: Mandatory target under [ADR-008](adr/ADR-008-mandatory-polyglot-stack.md); native clients staged for Phase 20.

Web: Next.js App Router + React + TypeScript. Server Components for server-rendered data; Client Components for interaction/browser APIs. Route Handlers are versioned BFF. Server-only boundaries guard secrets. Chat streams normalized events; persisted state is server truth.

Share API contracts, validation schemas, domain types/utilities, capability metadata, typed API client and platform-independent logic. Do not force DOM components into native clients or browser APIs into workers.

Desktop: Tauri 2 web shell with narrow allowlisted native bridge for notifications, file dialogs, secure settings, local AI and (later) isolated computer-use. No generic shell/unrestricted filesystem/network. Capabilities per window and native input validation.

Mobile: Swift/SwiftUI on Apple; Kotlin/Jetpack Compose on Android. Shared contracts/services only. Secure session storage, push, files, voice, monitoring and approval actions. Offline drafts only; sensitive actions online and policy-checked. Validate native dependencies when Phase 20 starts.

Versioned HTTPS API through Go ingress; internal gRPC to Python. Realtime notifies; clients fetch authorized state. Never expose provider/privileged DB keys. Accessibility: keyboard, screen reader, touch targets, contrast, theme, reduced motion and loading/empty/error/offline/partial/cancel states.
