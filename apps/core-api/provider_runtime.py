"""Private text transport and execution rehearsal. Live inference stays disabled."""

import asyncio
import re
from collections.abc import AsyncIterator, Callable, Mapping
from contextlib import aclosing
from dataclasses import dataclass, field
from datetime import UTC, datetime
from typing import Protocol
from uuid import UUID

import httpx
from pydantic import SecretStr

from execution_policy import QuotaCoordinator, evaluate_eligibility
from provider_contracts import CredentialReference, ExecutionRequest, Finish, ProviderStreamError, StreamEvent, TextDelta, TokenUsage
from provider_health import AccountHealth, HealthScope, plan_with_account_health
from provider_routing import RouteCandidate
from provider_stream import StreamLimits, decode_text_stream


class RuntimeErrorCode(Exception):
    def __init__(self, code: str):
        self.code = code
        super().__init__(code)


class PrivateVaultSQL(Protocol):
    """Trusted private SQL broker, NOT PostgREST or a client-supplied connection."""

    async def read_bound_secret(self, account_id: UUID, credential_id: UUID, provider_id: str) -> str | None: ...


class VaultCredentials:
    def __init__(self, broker: PrivateVaultSQL):
        self._broker = broker

    async def resolve(self, reference: CredentialReference) -> SecretStr:
        reference = CredentialReference.model_validate(reference.model_dump())
        try:
            async with asyncio.timeout(3):
                key = await self._broker.read_bound_secret(reference.account_id, reference.credential_id, reference.provider_id)
        except Exception:
            raise RuntimeErrorCode("CREDENTIAL_UNAVAILABLE") from None
        if type(key) is not str or not 1 <= len(key) <= 4096 or re.fullmatch(r"[!-~]+", key) is None:
            raise RuntimeErrorCode("CREDENTIAL_UNAVAILABLE")
        return SecretStr(key)


@dataclass(frozen=True, slots=True)
class PreparedText:
    url: str
    headers: dict[str, str] = field(repr=False)
    body: dict = field(repr=False)


def prepare_text(request: ExecutionRequest, key: SecretStr) -> PreparedText:
    """Fixed provider destinations and text-only payloads; not execution authority."""
    request = ExecutionRequest.model_validate(request.model_dump())
    provider, model = request.model.provider_id, request.model.model_id
    if request.credential is None or request.credential.provider_id != provider:
        raise RuntimeErrorCode("CREDENTIAL_UNAVAILABLE")
    value = key.get_secret_value()
    if not 1 <= len(value) <= 4096 or re.fullmatch(r"[!-~]+", value) is None:
        raise RuntimeErrorCode("CREDENTIAL_UNAVAILABLE")
    if sum(len(item.content.encode("utf-8")) for item in request.messages) > 64 * 1024:
        raise RuntimeErrorCode("INVALID_REQUEST")
    headers = {"Accept": "text/event-stream", "Accept-Encoding": "identity", "Content-Type": "application/json"}
    messages = [item.model_dump() for item in request.messages]
    if provider == "openrouter":
        if re.fullmatch(r"[a-zA-Z0-9._-]+/[a-zA-Z0-9._-]+:free", model) is None:
            raise RuntimeErrorCode("FREE_PROVIDER_NOT_VERIFIED")
        headers["Authorization"] = "Bearer " + value
        return PreparedText("https://openrouter.ai/api/v1/chat/completions", headers, {
            "model": model, "messages": messages, "stream": True,
            "max_tokens": request.max_output_tokens,
            "provider": {"allow_fallbacks": False, "data_collection": "deny"},
        })
    if provider == "deepseek":
        if re.fullmatch(r"[a-zA-Z0-9._-]+", model) is None:
            raise RuntimeErrorCode("INVALID_REQUEST")
        headers["Authorization"] = "Bearer " + value
        return PreparedText("https://api.deepseek.com/chat/completions", headers, {
            "model": model, "messages": messages, "stream": True,
            "max_tokens": request.max_output_tokens, "reasoning_effort": "none",
            "stream_options": {"include_usage": True},
        })
    if provider == "groq":
        if re.fullmatch(r"[a-zA-Z0-9._-]+(?:/[a-zA-Z0-9._-]+)?", model) is None:
            raise RuntimeErrorCode("INVALID_REQUEST")
        headers["Authorization"] = "Bearer " + value
        return PreparedText("https://api.groq.com/openai/v1/chat/completions", headers, {
            "model": model, "messages": messages, "stream": True,
            "max_completion_tokens": request.max_output_tokens, "n": 1,
            "store": False,
        })
    if provider == "gemini":
        if re.fullmatch(r"models/[a-zA-Z0-9._-]+", model) is None:
            raise RuntimeErrorCode("INVALID_REQUEST")
        headers["x-goog-api-key"] = value
        contents = []
        system = []
        for item in request.messages:
            if item.role == "system":
                if contents:
                    raise RuntimeErrorCode("INVALID_REQUEST")
                system.append({"text": item.content})
            else:
                contents.append({"role": "model" if item.role == "assistant" else "user", "parts": [{"text": item.content}]})
        if not contents or contents[0]["role"] != "user":
            raise RuntimeErrorCode("INVALID_REQUEST")
        body = {"contents": contents, "generationConfig": {"maxOutputTokens": request.max_output_tokens, "candidateCount": 1}}
        if system:
            body["systemInstruction"] = {"parts": system}
        return PreparedText("https://generativelanguage.googleapis.com/v1beta/" + model + ":streamGenerateContent?alt=sse", headers, body)
    raise RuntimeErrorCode("LIVE_EXECUTION_DISABLED")


class SyntheticTextTransport:
    """Only an actual HTTPX mock transport is accepted. No real socket path."""

    def __init__(self, transport: httpx.MockTransport):
        if type(transport) is not httpx.MockTransport:
            raise RuntimeErrorCode("LIVE_EXECUTION_DISABLED")
        self._transport = transport

    async def stream(self, request: ExecutionRequest, key: SecretStr, cancel: asyncio.Event | None = None) -> AsyncIterator[StreamEvent]:
        prepared = prepare_text(request, key)
        if cancel is not None and cancel.is_set():
            raise RuntimeErrorCode("PROVIDER_STREAM_CANCELLED")
        try:
            async with asyncio.timeout(request.timeout_seconds), httpx.AsyncClient(
                transport=self._transport, trust_env=False, follow_redirects=False,
            ) as client:
                async with client.stream("POST", prepared.url, json=prepared.body, headers=prepared.headers) as response:
                    if response.status_code in (401, 403):
                        raise RuntimeErrorCode("PROVIDER_AUTH_FAILED")
                    if response.status_code == 402:
                        raise RuntimeErrorCode("PROVIDER_COST_UNSAFE")
                    if response.status_code == 429:
                        raise RuntimeErrorCode("PROVIDER_RATE_LIMITED")
                    if response.status_code != 200:
                        raise RuntimeErrorCode("PROVIDER_UNAVAILABLE")
                    if response.headers.get("content-type", "").split(";", 1)[0].strip().lower() != "text/event-stream" or response.headers.get("content-encoding", "identity").lower() != "identity":
                        raise RuntimeErrorCode("PROVIDER_STREAM_INVALID")
                    async with aclosing(decode_text_stream(response.aiter_bytes(), request.model.provider_id,
                        limits=StreamLimits(timeout_seconds=request.timeout_seconds), cancel=cancel)) as events:
                        async for event in events:
                            yield event
        except TimeoutError:
            raise RuntimeErrorCode("PROVIDER_STREAM_TIMEOUT") from None
        except ProviderStreamError as error:
            raise RuntimeErrorCode(error.code) from None
        except RuntimeErrorCode:
            raise
        except Exception:
            raise RuntimeErrorCode("PROVIDER_UNAVAILABLE") from None


@dataclass(frozen=True, slots=True)
class RehearsalResult:
    request_id: UUID
    provider: str
    code: str
    usage: TokenUsage | None = None
    text: str | None = field(default=None, repr=False)
    simulated: bool = True


def _complete_usage(usage: TokenUsage | None) -> bool:
    return (usage is not None and usage.cost_status == "zero_reported"
        and all(type(value) is int and 0 <= value <= 2**53 - 1 for value in (usage.input_tokens, usage.output_tokens, usage.total_tokens))
        and usage.total_tokens >= max(usage.input_tokens, usage.output_tokens))


async def rehearse_text_completion(
    request: ExecutionRequest, candidates: tuple[RouteCandidate, ...], health: Mapping[HealthScope, AccountHealth],
    *, quota: QuotaCoordinator, credentials: VaultCredentials, transport: SyntheticTextTransport,
    automatic: bool = False, cancel: asyncio.Event | None = None,
    clock: Callable[[], datetime] = lambda: datetime.now(UTC),
) -> RehearsalResult:
    """Exercise reserve/claim/stream/settle using synthetic fixtures only.

    Never registered as a public route. No automatic retry after dispatch.
    A fresh reserve/claim is required; even a successful rehearsal is not
    authorization to execute real provider requests.
    """
    if type(transport) is not SyntheticTextTransport:
        raise RuntimeErrorCode("LIVE_EXECUTION_DISABLED")
    def result(code, usage=None, text=None):
        return RehearsalResult(request.request_id, request.model.provider_id, code, usage, text)
    if cancel is not None and cancel.is_set():
        return result("PROVIDER_STREAM_CANCELLED")
    plan = plan_with_account_health(request, candidates, health, now=clock(), automatic=automatic)
    if plan.target is None:
        return result(plan.code)
    selected = next(item for item in candidates if item.target == plan.target)
    request = ExecutionRequest.model_validate({**request.model_dump(), "model": plan.target.model, "credential": plan.target.credential})
    reserved = False
    settlement_attempted = False
    try:
        async with asyncio.timeout(request.timeout_seconds):
            reservation = await quota.reserve(request, selected.account, selected.evidence)
            if reservation.code != "RESERVED":
                return result(reservation.code)
            reserved = True
            secret = await credentials.resolve(request.credential)
            if cancel is not None and cancel.is_set():
                raise RuntimeErrorCode("PROVIDER_STREAM_CANCELLED")
            now = clock()
            if evaluate_eligibility(request, selected.account, selected.evidence, now=now).state != "verified_free_eligible" or plan_with_account_health(request, (selected,), health, now=now).target != plan.target:
                raise RuntimeErrorCode("FREE_PROVIDER_NOT_VERIFIED")
            claim = await quota.transition(request, "claim")
            if claim.code != "CLAIMED":
                # Claim may have succeeded before the response was lost. Do not replay.
                if claim.code in ("ALREADY_CLAIMED", "RESERVATION_OUTCOME_UNKNOWN"):
                    settlement_attempted = True
                raise RuntimeErrorCode(claim.code)
            pieces = []
            finish = None
            async with aclosing(transport.stream(request, secret, cancel)) as events:
                async for event in events:
                    if isinstance(event, TextDelta) and finish is None:
                        pieces.append(event.text)
                    elif isinstance(event, Finish) and finish is None:
                        finish = event
                    else:
                        raise RuntimeErrorCode("PROVIDER_STREAM_INVALID")
            if finish is None:
                raise RuntimeErrorCode("PROVIDER_STREAM_TRUNCATED")
            settlement_attempted = True
            settled = await quota.transition(request, "settle", usage=finish.usage)
            if settled.code != "SETTLED" or not _complete_usage(finish.usage):
                return result("ACCOUNTING_PENDING")
            return result("SIMULATED_SETTLED", finish.usage, "".join(pieces))
    except TimeoutError:
        return result("PROVIDER_STREAM_TIMEOUT")
    except RuntimeErrorCode as error:
        return result(error.code)
    except Exception:
        return result("PROVIDER_UNAVAILABLE")
    finally:
        if reserved and not settlement_attempted:
            # Cancellation after claim conservatively leaves an ambiguous ledger row.
            # A failed cleanup remains recoverable through the existing durable expiry.
            await quota.transition(request, "cancel")
