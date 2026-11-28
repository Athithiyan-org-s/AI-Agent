# ADR-006: Desktop and Mobile
Status: Proposed; owner approval pending; implementation deferred. Date: 2026-11-28.
Context: future OS integration/local AI/files desktop and push/voice/files/approvals mobile, sharing contracts safely.
Options: Tauri 2/Electron/native; React Native Expo/Flutter/native.
Decision: Tauri 2 shell with narrow allowlisted bridge; Electron fallback. React Native + Expo with shared contracts/services, native UI.
Pros: web reuse, smaller desktop footprint, TS reuse. Cons: Rust/WebView/plugin differences; mobile native dependency/UI work.
Security: allowlisted native commands, scoped permissions, no generic shell/unrestricted FS/network; secure mobile storage/OS permissions.
Cost: signing, stores, runners and support; defer.
Migration: stable API/contracts first; Phase 20 compatibility validation.
