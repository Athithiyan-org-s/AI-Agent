"""Opt-in encrypted, single-process restart persistence for the loopback web."""

import json
import os
import re
import secrets
import sqlite3
from pathlib import Path


class SessionStore:
    """An atomic authenticated snapshot. Never use this on a shared filesystem."""

    def __init__(self, path: str, key: str, binding: str):
        from cryptography.hazmat.primitives.ciphers.aead import AESGCM

        raw = Path(path)
        if not raw.is_absolute() or raw.is_symlink() or raw.parent.is_symlink():
            raise ValueError("Private absolute session database required")
        target = raw.resolve()
        code_dir = Path(__file__).resolve().parent
        # Source layout and container layout have different parent depths.
        repository = code_dir.parent.parent if code_dir.name == "core-api" and code_dir.parent.name == "apps" else code_dir
        if target.is_relative_to(repository):
            raise ValueError("Session database must be outside application code")
        if not target.parent.is_dir() or not re.fullmatch(r"[0-9a-fA-F]{64}", key):
            raise ValueError("Private directory and 256-bit key required")
        if os.name != "nt" and target.parent.stat().st_mode & 0o077:
            raise ValueError("Session directory must have mode 0700")
        self.cipher = AESGCM(bytes.fromhex(key))
        self.binding = ("thinkframe-session-v1\0" + binding).encode()
        self.failed = False
        self.lock = None
        self.db = None
        try:
            # A separate SQLite file provides a process-wide exclusive lease.
            lock = target.with_name(target.name + ".lock")
            for item in (target, lock):
                if item.is_symlink() or (item.exists() and not item.is_file()):
                    raise ValueError("Invalid session storage path")
                fd = os.open(item, os.O_CREAT | os.O_RDWR, 0o600)
                os.close(fd)
                if os.name != "nt" and item.stat().st_mode & 0o077:
                    raise ValueError("Session file must have mode 0600")
            self.lock = sqlite3.connect(lock, timeout=0, isolation_level=None)
            self.lock.execute("BEGIN EXCLUSIVE")
            self.db = sqlite3.connect(target, timeout=1)
            self.db.execute("PRAGMA synchronous=FULL")
            self.db.execute("CREATE TABLE IF NOT EXISTS snapshot (id INTEGER PRIMARY KEY CHECK(id=1), payload BLOB NOT NULL)")
            self.db.commit()
        except Exception:
            self.close()
            raise RuntimeError("Session storage unavailable or already in use") from None

    def load(self) -> dict:
        from cryptography.exceptions import InvalidTag

        try:
            row = self.db.execute("SELECT payload FROM snapshot WHERE id=1").fetchone()
            if row is None:
                return {"sessions": {}, "flows": {}}
            payload = row[0]
            if not isinstance(payload, bytes) or not 28 <= len(payload) <= 40 * 1024 * 1024:
                raise ValueError("Invalid session snapshot")
            result = json.loads(self.cipher.decrypt(payload[:12], payload[12:], self.binding))
            if not isinstance(result, dict) or set(result) != {"sessions", "flows"}:
                raise ValueError("Invalid session snapshot")
            return result
        except (InvalidTag, sqlite3.Error, ValueError, TypeError):
            self.failed = True
            raise RuntimeError("Session storage authentication failed") from None

    def save(self, value: dict) -> None:
        if self.failed:
            raise RuntimeError("Session storage unavailable")
        try:
            raw = json.dumps(value, separators=(",", ":"), allow_nan=False).encode()
            if len(raw) > 32 * 1024 * 1024:
                raise ValueError("Session storage capacity reached")
            nonce = secrets.token_bytes(12)
            payload = nonce + self.cipher.encrypt(nonce, raw, self.binding)
            with self.db:
                self.db.execute("INSERT INTO snapshot(id,payload) VALUES(1,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload", (payload,))
        except (sqlite3.Error, ValueError, TypeError, OverflowError):
            self.failed = True
            raise RuntimeError("Session storage unavailable") from None

    def close(self) -> None:
        if self.db is not None:
            self.db.close()
            self.db = None
        if self.lock is not None:
            self.lock.close()
            self.lock = None
