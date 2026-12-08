"""Typed low-risk tool boundary. Caller data is never executable code."""
import asyncio
import json
import os
import re
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

SOCKET = "/run/thinkframe/tools/tool.sock"
MAX_FRAME = 64 * 1024
ALLOWED = ("text_stats", "sha256", "json_keys")


class ToolRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    invocation_id: UUID
    workspace_id: UUID
    name: Literal["text_stats", "sha256", "json_keys"]
    input: str = Field(max_length=16384, repr=False)


class ToolResult(BaseModel):
    model_config = ConfigDict(extra="forbid")
    invocation_id: UUID
    data: dict | None = Field(repr=False)
    error: str | None


class ToolUnavailable(Exception):
    pass


def enabled():
    return os.getenv("THINKFRAME_RUST_TOOLS_ENABLED") == "true"


class ToolRegistry:
    """The trusted caller must authenticate and reauthorize the workspace.
    Only pure text/hash/JSON tools are accepted. Approvals cannot grant
    additional capabilities or arbitrary execution through this registry.
    """
    def __init__(self):
        self.capacity = asyncio.Semaphore(4)

    async def execute(self, request: ToolRequest, *, authorize):
        if not enabled():
            raise ToolUnavailable("TOOL_DISABLED")
        request = ToolRequest.model_validate(request.model_dump())
        if len(request.input.encode("utf-8")) > 16384:
            raise ToolUnavailable("INVALID_INPUT")
        async with asyncio.timeout(4), self.capacity:
            await authorize(request.workspace_id)
            body = json.dumps({"invocation_id": str(request.invocation_id),
                "name": request.name, "input": request.input}, ensure_ascii=False,
                separators=(",", ":")).encode()
            if len(body) > MAX_FRAME:
                raise ToolUnavailable("INVALID_INPUT")
            reader = writer = None
            try:
                reader, writer = await asyncio.open_unix_connection(SOCKET)
                writer.write(len(body).to_bytes(4, "big") + body)
                await writer.drain()
                length = int.from_bytes(await reader.readexactly(4), "big")
                if not 1 <= length <= MAX_FRAME:
                    raise ValueError("Invalid frame")
                result = ToolResult.model_validate_json(await reader.readexactly(length))
                if result.invocation_id != request.invocation_id or (result.error is None) == (result.data is None):
                    raise ValueError("Invalid invocation binding")
                if result.error:
                    if result.error not in {"INVALID_INPUT", "INVALID_JSON", "JSON_OBJECT_REQUIRED",
                                            "JSON_KEYS_EXCEED_BOUND", "TOOL_NOT_ALLOWED"}:
                        raise ValueError("Invalid tool error")
                else:
                    data = result.data
                    if request.name == "sha256":
                        valid = set(data) == {"sha256"} and isinstance(data["sha256"], str) and re.fullmatch(r"[0-9a-f]{64}", data["sha256"])
                    elif request.name == "text_stats":
                        valid = set(data) == {"bytes", "characters", "words", "lines"} and all(
                            type(v) is int and 0 <= v <= 16384 for v in data.values())
                    else:
                        valid = set(data) == {"keys"} and isinstance(data["keys"], list) and len(data["keys"]) <= 128 and all(
                            isinstance(k, str) and len(k.encode()) <= 256 for k in data["keys"])
                    if not valid:
                        raise ValueError("Invalid tool result")
                await authorize(request.workspace_id)
                return result
            except (OSError, ValueError, asyncio.IncompleteReadError):
                raise ToolUnavailable("TOOL_UNAVAILABLE") from None
            finally:
                if writer is not None:
                    writer.close()
                    try:
                        await writer.wait_closed()
                    except OSError:
                        pass
