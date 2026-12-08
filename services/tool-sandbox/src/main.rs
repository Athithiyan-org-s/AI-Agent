//! Pure, allowlisted tools over a bounded Unix-socket protocol.
//! No filesystem operations, child processes, dynamic code, networking or credentials.
#![forbid(unsafe_code)]

use serde::{Deserialize, Serialize};
use serde_json::{Value, json};
use sha2::{Digest, Sha256};
use std::io::{self, Read, Write};
use std::os::unix::fs::PermissionsExt;
use std::os::unix::net::{UnixListener, UnixStream};
use std::path::Path;
use std::time::Duration;

const SOCKET: &str = "/run/thinkframe/tools/tool.sock";
const MAX_FRAME: usize = 64 * 1024;
const MAX_INPUT: usize = 16 * 1024;

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Request {
    invocation_id: String,
    name: String,
    input: String,
}

#[derive(Serialize)]
struct Response {
    invocation_id: String,
    data: Option<Value>,
    error: Option<&'static str>,
}

fn execute(req: &Request) -> Result<Value, &'static str> {
    if req.invocation_id.len() != 36 ||
        !req.invocation_id.bytes().all(|b| b.is_ascii_hexdigit() || b == b'-') ||
        req.input.len() > MAX_INPUT {
        return Err("INVALID_INPUT");
    }
    match req.name.as_str() {
        "text_stats" => Ok(json!({
            "bytes": req.input.len(),
            "characters": req.input.chars().count(),
            "words": req.input.split_whitespace().count(),
            "lines": req.input.lines().count()
        })),
        "sha256" => Ok(json!({"sha256": format!("{:x}", Sha256::digest(req.input.as_bytes()))})),
        "json_keys" => {
            let value: Value = serde_json::from_str(&req.input).map_err(|_| "INVALID_JSON")?;
            let object = value.as_object().ok_or("JSON_OBJECT_REQUIRED")?;
            if object.len() > 128 || object.keys().any(|key| key.len() > 256) {
                return Err("JSON_KEYS_EXCEED_BOUND");
            }
            Ok(json!({"keys": object.keys().collect::<Vec<_>>()}))
        }
        _ => Err("TOOL_NOT_ALLOWED"),
    }
}

fn exchange(mut socket: UnixStream) -> io::Result<()> {
    socket.set_read_timeout(Some(Duration::from_secs(2)))?;
    socket.set_write_timeout(Some(Duration::from_secs(2)))?;
    let mut length = [0u8; 4];
    socket.read_exact(&mut length)?;
    let size = u32::from_be_bytes(length) as usize;
    if size == 0 || size > MAX_FRAME {
        return Err(io::Error::new(io::ErrorKind::InvalidData, "Invalid frame"));
    }
    let mut payload = vec![0u8; size];
    socket.read_exact(&mut payload)?;
    let request: Request = serde_json::from_slice(&payload)
        .map_err(|_| io::Error::new(io::ErrorKind::InvalidData, "Invalid request"))?;
    let outcome = execute(&request);
    let response = match outcome {
        Ok(data) => Response { invocation_id: request.invocation_id, data: Some(data), error: None },
        Err(error) => Response { invocation_id: request.invocation_id, data: None, error: Some(error) },
    };
    let body = serde_json::to_vec(&response)
        .map_err(|_| io::Error::other("Invalid response"))?;
    if body.len() > MAX_FRAME {
        return Err(io::Error::new(io::ErrorKind::InvalidData, "Response too large"));
    }
    socket.write_all(&(body.len() as u32).to_be_bytes())?;
    socket.write_all(&body)?;
    Ok(())
}

fn main() -> io::Result<()> {
    // Never unlink a pre-existing file or bind a caller-supplied path.
    let listener = UnixListener::bind(Path::new(SOCKET))?;
    std::fs::set_permissions(SOCKET, std::fs::Permissions::from_mode(0o600))?;
    // Serial bounded execution: no untrusted task can spawn additional work.
    for connection in listener.incoming() {
        if let Ok(socket) = connection {
            let _ = exchange(socket);
        }
    }
    Ok(())
}
