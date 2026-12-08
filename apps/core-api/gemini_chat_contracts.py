"""Strict caller-visible Gemini jobs and private worker context."""
import os
from datetime import datetime, UTC, timedelta
from typing import Annotated, Literal, Union
from uuid import UUID
from pathlib import Path

from pydantic import BaseModel, ConfigDict, Field, model_validator
from execution_policy import AccountEvidence, ModelEvidence
from provider_health import AccountHealth

class Strict(BaseModel):
    model_config = ConfigDict(strict=True, frozen=True, extra="forbid")

class ListRuns(Strict):
    operation: Literal["list"]
    workspace_id: UUID

class Submit(Strict):
    operation: Literal["submit"]
    workspace_id: UUID
    id: UUID
    prompt: str = Field(min_length=1,max_length=4000,repr=False)
    max_output: int = Field(ge=1,le=512)
    consent: Literal[True]

    @model_validator(mode="after")
    def bounded(self):
        if not self.prompt.strip() or len(self.prompt.encode("utf-8"))>4000 or self.consent is not True:
            raise ValueError("Invalid Gemini submission")
        return self

class RunAction(Strict):
    operation: Literal["read","cancel","forget"]
    workspace_id: UUID
    id: UUID

class Regenerate(Strict):
    operation: Literal["regenerate"]
    workspace_id: UUID
    id: UUID
    source_id: UUID
    consent: Literal[True]

    @model_validator(mode="after")
    def distinct(self):
        if self.source_id == self.id or self.consent is not True:
            raise ValueError("Invalid regeneration")
        return self


class Compare(Strict):
    operation: Literal["compare"]
    workspace_id: UUID
    ids: list[UUID] = Field(min_length=2, max_length=3)

    @model_validator(mode="after")
    def distinct(self):
        if len(set(self.ids)) != len(self.ids):
            raise ValueError("Duplicate comparison run")
        return self


class Continue(Strict):
    operation: Literal["continue"]
    workspace_id: UUID
    id: UUID
    source_id: UUID
    prompt: str = Field(min_length=1, max_length=2000, repr=False)
    max_output: int = Field(ge=1, le=512)
    consent: Literal[True]

    @model_validator(mode="after")
    def bounded(self):
        if (self.source_id == self.id or self.consent is not True
                or not self.prompt.strip() or len(self.prompt.encode("utf-8")) > 2000):
            raise ValueError("Invalid continuation")
        return self


StageName = Literal["draft", "review", "finalize"]


class AgentStart(Strict):
    operation: Literal["agent_start"]
    workspace_id: UUID
    id: UUID
    task: str = Field(min_length=1, max_length=1200, repr=False)
    max_output: int = Field(ge=1, le=512)
    consent: Literal[True]

    @model_validator(mode="after")
    def bounded(self):
        if not self.task.strip() or len(self.task.encode("utf-8")) > 1200 or self.consent is not True:
            raise ValueError("Invalid agent task")
        return self


class AgentList(Strict):
    operation: Literal["agent_list"]
    workspace_id: UUID


class AgentRead(Strict):
    operation: Literal["agent_read"]
    workspace_id: UUID
    root_id: UUID


class AgentAdvance(Strict):
    operation: Literal["agent_advance"]
    workspace_id: UUID
    root_id: UUID
    stage: Literal["review", "finalize"]
    consent: Literal[True]

    @model_validator(mode="after")
    def confirmed(self):
        if self.consent is not True:
            raise ValueError("Explicit consent required")
        return self


class ContextSelection(Strict):
    workspace_id: UUID
    id: UUID
    mode: Literal["chat", "agent"]
    prompt: str = Field(min_length=1, max_length=2000, repr=False)
    max_output: int = Field(ge=1, le=512)
    document_query: str | None = Field(default=None, min_length=1, max_length=256)
    use_memories: bool = False

    @model_validator(mode="after")
    def selection_bounds(self):
        if (not self.prompt.strip()
                or len(self.prompt.encode("utf-8")) > (400 if self.mode == "agent" else 2000)
                or not (self.document_query or self.use_memories)
                or (self.document_query is not None and not self.document_query.strip())):
            raise ValueError("Invalid context selection")
        return self


class ContextPreview(ContextSelection):
    operation: Literal["context_preview"]


class ContextSubmit(ContextSelection):
    operation: Literal["context_submit"]
    digest: str = Field(pattern=r"^[0-9a-f]{64}$")
    consent: Literal[True]

    @model_validator(mode="after")
    def confirmed(self):
        if self.consent is not True:
            raise ValueError("Explicit context consent required")
        return self


class ContextDocument(Strict):
    document_id: UUID
    revision: str = Field(pattern=r"^[0-9a-f]{64}$")
    ordinal: int = Field(ge=0, le=511)


class GeminiContextPreview(Strict):
    id: UUID
    workspace_id: UUID
    actor_id: UUID
    mode: Literal["chat", "agent"]
    model_id: str = Field(pattern=r"^models/[a-zA-Z0-9._-]+$", max_length=200)
    max_output: int = Field(ge=1, le=512)
    prompt: str = Field(min_length=1, max_length=4000, repr=False)
    digest: str = Field(pattern=r"^[0-9a-f]{64}$")
    documents: list[ContextDocument] = Field(max_length=4)
    memory_ids: list[UUID] = Field(max_length=2)


Command = Annotated[Union[ListRuns, Submit, RunAction, Regenerate, Compare, Continue,
                          AgentStart, AgentList, AgentRead, AgentAdvance, ContextPreview, ContextSubmit],
                    Field(discriminator="operation")]

class VerifiedUsage(Strict):
    input_tokens: int = Field(ge=0,le=1000000)
    output_tokens: int = Field(ge=1,le=512)
    total_tokens: int = Field(ge=1,le=1000000)
    cost_status: Literal["zero_verified"]

    @model_validator(mode="after")
    def sums(self):
        if self.total_tokens < self.input_tokens+self.output_tokens:
            raise ValueError("Invalid usage")
        return self

class GeminiRun(Strict):
    id: UUID
    workspace_id: UUID
    actor_id: UUID
    kind: Literal["gemini_chat"]
    state: Literal["queued","running","succeeded","failed","cancelled","reconciliation_required"]
    prompt: str = Field(min_length=1,max_length=4000,repr=False)
    model_id: str = Field(pattern=r"^models/[a-zA-Z0-9._-]+$",max_length=200)
    max_output: int = Field(ge=1,le=512)
    created_at: datetime
    expires_at: datetime
    error_code: str | None
    answer_state: Literal["not_available","accounting_pending","available"]
    answer: str | None = Field(repr=False,max_length=12000)
    usage: VerifiedUsage | None

    @model_validator(mode="after")
    def release(self):
        if self.answer_state == "available":
            if self.state != "succeeded" or not self.answer or not self.answer.strip() or self.usage is None:
                raise ValueError("Unverified release")
            if len(self.answer.encode("utf-8"))>12000 or self.usage.output_tokens>self.max_output:
                raise ValueError("Invalid answer bound")
        elif self.answer is not None or self.usage is not None:
            raise ValueError("Unreleased response")
        if (self.answer_state=="accounting_pending" and self.state!="succeeded"
                or self.state=="succeeded" and self.answer_state=="not_available"):
            raise ValueError("Invalid accounting state")
        return self

class AgentStage(Strict):
    role: StageName
    id: UUID
    run: GeminiRun | None


class GeminiAgentView(Strict):
    root_id: UUID
    workspace_id: UUID
    actor_id: UUID
    task: str = Field(min_length=1, max_length=1200, repr=False)
    max_output: int = Field(ge=1, le=512)
    stages: list[AgentStage] = Field(min_length=3, max_length=3)
    next_stage: Literal["review", "finalize"] | None


class Context(Strict):
    id: UUID
    workspace_id: UUID
    actor_id: UUID
    prompt: str = Field(min_length=1,max_length=4000,repr=False)
    model_id: str = Field(pattern=r"^models/[a-zA-Z0-9._-]+$",max_length=200)
    max_output: int = Field(ge=1,le=512)
    catalog_input_limit: int = Field(ge=1,le=2**53-1)
    catalog_output_limit: int = Field(ge=1,le=2**53-1)
    remaining_requests: int = Field(ge=0,le=2**53-1)
    account: AccountEvidence = Field(repr=False)
    evidence: ModelEvidence = Field(repr=False)
    health: AccountHealth

class TokenProfile(Strict):
    model_id: str = Field(pattern=r"^models/[a-zA-Z0-9._-]+$",max_length=200)
    max_prompt_bytes: int = Field(ge=1,le=4000)
    input_tokens_upper_bound: int = Field(ge=1,le=999999)
    context_window: int = Field(ge=2,le=1000000)
    max_output_tokens: int = Field(ge=1,le=512)
    verified_at: datetime
    expires_at: datetime
    evidence_sha256: str = Field(pattern=r"^[a-f0-9]{64}$")

    def authorize(self, context: Context):
        now = datetime.now(UTC)
        if (self.verified_at.utcoffset() is None or self.expires_at.utcoffset() is None
                or not now-timedelta(hours=24)<=self.verified_at<=now<self.expires_at
                or self.expires_at-self.verified_at>timedelta(hours=24)
                or self.model_id!=context.model_id
                or len(context.prompt.encode("utf-8"))>self.max_prompt_bytes
                or context.max_output>min(self.max_output_tokens,context.catalog_output_limit)
                or self.input_tokens_upper_bound>context.catalog_input_limit
                or self.input_tokens_upper_bound+context.max_output>self.context_window):
            raise ValueError("Invalid token evidence")

def enabled():
    return (os.getenv("THINKFRAME_GEMINI_CHAT_ENABLED")=="true"
            and os.getenv("PYTHON_GEMINI_BYOK_ENABLED")=="true"
            and os.getenv("PYTHON_OFFLINE_EXECUTION_ENABLED")!="true")

def caller_allowed(user_id, workspace_id):
    try:
        return (enabled() and UUID(os.environ["AI_GEMINI_LIVE_USER_ID"])==user_id
                and UUID(os.environ["AI_GEMINI_LIVE_WORKSPACE_ID"])==workspace_id)
    except (KeyError,ValueError):
        return False

def read_profile(context):
    path = Path(os.environ["THINKFRAME_GEMINI_TOKEN_PROFILE_FILE"])
    with path.open("rb") as source:
        raw = source.read(4097)
    if len(raw)>4096:
        raise ValueError("Token profile too large")
    profile=TokenProfile.model_validate_json(raw)
    profile.authorize(context)
    return profile
