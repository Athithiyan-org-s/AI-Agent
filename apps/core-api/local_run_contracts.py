"""Caller and worker contracts for explicitly local, durable inference."""
import os
from datetime import datetime
from typing import Annotated, Literal
from urllib.parse import urlsplit
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field, model_validator
from durable_worker import DurableJob
from local_agent import LocalPlanResult
from provider_contracts import Message

Mode = Literal["chat", "team"]
TERMINAL = {"succeeded","failed","cancelled","reconciliation_required"}


def enabled():
    return (os.getenv("THINKFRAME_LOCAL_DURABLE_ENABLED") == "true"
            and os.getenv("THINKFRAME_LOCAL_INFERENCE_ENABLED") == "true")


def local_database(origin: str) -> bool:
    # Durable local prompts must not be persisted on hosted Supabase.
    try:
        u = urlsplit(origin)
        return (u.scheme == "http" and u.hostname in {"localhost","127.0.0.1","::1"}
                and u.port is not None and not u.username and not u.password
                and u.path in ("","/") and not u.query and not u.fragment)
    except ValueError:
        return False


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Submit(Strict):
    operation: Literal["submit"]
    id: UUID
    workspace_id: UUID
    mode: Mode = "chat"
    prompt: str = Field(min_length=1,max_length=4000,repr=False)
    max_output: int = Field(default=256,strict=True,ge=1,le=512)
    parent_id: UUID | None = None

    @model_validator(mode="after")
    def bounds(self):
        if not self.prompt.strip() or len(self.prompt.encode()) > (2000 if self.mode == "team" else 4000):
            raise ValueError("Invalid prompt")
        if self.parent_id == self.id or (self.mode == "team" and self.parent_id is not None):
            raise ValueError("Invalid conversation reference")
        return self


class ReadCancel(Strict):
    operation: Literal["read","cancel","forget"]
    workspace_id: UUID
    id: UUID


class ListRuns(Strict):
    operation: Literal["list"]
    workspace_id: UUID


Command = Annotated[Submit | ReadCancel | ListRuns,Field(discriminator="operation")]


class LocalRun(DurableJob):
    mode: Mode
    prompt: str = Field(min_length=1,max_length=4000,repr=False)
    max_output: int = Field(ge=1,le=512)
    parent_id: UUID | None
    expires_at: datetime
    created_at: datetime

    @model_validator(mode="after")
    def result_scope(self):
        if (self.state == "succeeded") != (self.result is not None):
            raise ValueError("Invalid terminal local result")
        if self.result is not None:
            result = LocalPlanResult.model_validate(self.result)
            roles = ["draft", "review", "finalize"] if self.mode == "team" else ["chat"]
            if ([step.role for step in result.steps] != roles
                    or len(result.text.encode()) > 12000
                    or result.completion_tokens > self.max_output
                    or result.total_completion_tokens != sum(step.completion_tokens for step in result.steps)
                    or result.total_prompt_tokens != sum(step.prompt_tokens for step in result.steps)
                    or result.completion_tokens != result.steps[-1].completion_tokens
                    or any(len(step.text.encode()) > 1800 for step in result.steps)):
                raise ValueError("Invalid local result binding")
        return self


class Context(Strict):
    id: UUID
    workspace_id: UUID
    actor_id: UUID
    mode: Mode
    messages: list[Message] = Field(min_length=1,max_length=3,repr=False)
    max_output: int = Field(strict=True,ge=1,le=512)

    @model_validator(mode="after")
    def valid_context(self):
        roles = [m.role for m in self.messages]
        if roles not in (["user"],["user","assistant","user"]) or (self.mode == "team" and len(roles)!=1):
            raise ValueError("Invalid local context")
        if sum(len(m.content.encode()) for m in self.messages)>8192:
            raise ValueError("Context exceeds bound")
        return self
