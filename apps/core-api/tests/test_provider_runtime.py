import asyncio
import json
from datetime import UTC, datetime, timedelta
from uuid import uuid4

import httpx
import pytest
from pydantic import SecretStr

from execution_policy import QuotaCoordinator
from provider_contracts import CredentialReference, ExecutionRequest, Finish, Message, ModelReference, TextDelta
from provider_health import HealthEvent, HealthScope, transition_health
from provider_runtime import RuntimeErrorCode, SyntheticTextTransport, VaultCredentials, prepare_text, rehearse_text_completion
from test_provider_routing import candidate


@pytest.fixture
def request_data():
    return ExecutionRequest(request_id=uuid4(), workspace_id=uuid4(), user_id=uuid4(), model=ModelReference(provider_id="openrouter", model_id="fixture/a:free"), messages=(Message(role="user", content="synthetic input"),), max_output_tokens=100)


def bound(request, provider="openrouter", model="fixture/a:free"):
    return request.model_copy(update={"model": ModelReference(provider_id=provider, model_id=model), "credential": CredentialReference(provider_id=provider, account_id=uuid4(), credential_id=uuid4())})


class Broker:
    def __init__(self, value="synthetic-secret"):
        self.value = value
        self.calls = []

    async def read_bound_secret(self, account_id, credential_id, provider_id):
        self.calls.append((account_id, credential_id, provider_id))
        if isinstance(self.value, Exception):
            raise self.value
        return self.value


@pytest.mark.parametrize("value", [None, "", "x\ny", "x y", "x" * 4097, True, RuntimeError("private secret")])
def test_vault_denies_invalid_secret(request_data, value):
    broker = Broker(value)
    ref = bound(request_data).credential
    with pytest.raises(RuntimeErrorCode, match="^CREDENTIAL_UNAVAILABLE$"):
        asyncio.run(VaultCredentials(broker).resolve(ref))
    assert broker.calls == [(ref.account_id, ref.credential_id, ref.provider_id)]


def test_vault_reference_and_redaction(request_data):
    ref = bound(request_data).credential
    secret = asyncio.run(VaultCredentials(Broker()).resolve(ref))
    assert secret.get_secret_value() == "synthetic-secret"
    assert "synthetic-secret" not in repr(secret)


@pytest.mark.parametrize("provider,model,url,header", [
    ("openrouter", "fixture/a:free", "https://openrouter.ai/api/v1/chat/completions", "Authorization"),
    ("groq", "fixture-model", "https://api.groq.com/openai/v1/chat/completions", "Authorization"),
    ("gemini", "models/fixture", "https://generativelanguage.googleapis.com/v1beta/models/fixture:streamGenerateContent?alt=sse", "x-goog-api-key"),
])
def test_fixed_origin_payload_and_secret_redaction(request_data, provider, model, url, header):
    prepared = prepare_text(bound(request_data, provider, model), SecretStr("synthetic-secret"))
    assert prepared.url == url and header in prepared.headers
    assert "synthetic-secret" not in repr(prepared) and "synthetic input" not in repr(prepared)
    assert "synthetic-secret" not in url and "synthetic-secret" not in json.dumps(prepared.body)
    if provider == "openrouter":
        assert prepared.body["provider"]["allow_fallbacks"] is False and prepared.body["model"].endswith(":free")
    elif provider == "gemini":
        assert prepared.body["generationConfig"]["maxOutputTokens"] == 100
    else:
        assert prepared.body["max_completion_tokens"] == 100


@pytest.mark.parametrize("provider,model", [("openrouter", "fixture/paid"), ("openrouter", "openrouter/free"), ("groq", "https://elsewhere.test"), ("gemini", "models/../escape")])
def test_paid_auto_and_url_model_rejected(request_data, provider, model):
    with pytest.raises(RuntimeErrorCode):
        prepare_text(bound(request_data, provider, model), SecretStr("synthetic-secret"))


def test_no_real_transport():
    with pytest.raises(RuntimeErrorCode, match="LIVE_EXECUTION_DISABLED"):
        SyntheticTextTransport(httpx.AsyncHTTPTransport())


COMPATIBLE = (b'data: {"choices":[{"delta":{"content":"ok"},"finish_reason":"stop"}]}\n\n'
              b'data: {"choices":[],"usage":{"prompt_tokens":2,"completion_tokens":1,"total_tokens":3,"cost":0}}\n\n'
              b'data: [DONE]\n\n')
GEMINI = b'data: {"candidates":[{"content":{"parts":[{"text":"ok"}]},"finishReason":"STOP"}],"usageMetadata":{"promptTokenCount":2,"candidatesTokenCount":1,"totalTokenCount":3}}\n\n'


def mock_stream(body=COMPATIBLE, status=200, headers=None):
    calls = []

    def handle(request):
        calls.append(request)
        return httpx.Response(status, content=body, headers=headers or {"Content-Type": "text/event-stream"})

    return SyntheticTextTransport(httpx.MockTransport(handle)), calls


async def collect(transport, request, cancel=None):
    return [event async for event in transport.stream(request, SecretStr("synthetic-secret"), cancel)]


@pytest.mark.parametrize("provider,model,body", [("openrouter", "fixture/a:free", COMPATIBLE), ("groq", "fixture-model", COMPATIBLE), ("gemini", "models/fixture", GEMINI)])
def test_real_decoder_in_synthetic_http_stream(request_data, provider, model, body):
    transport, calls = mock_stream(body)
    events = asyncio.run(collect(transport, bound(request_data, provider, model)))
    assert events[0] == TextDelta("ok") and isinstance(events[-1], Finish)
    assert len(calls) == 1 and calls[0].method == "POST"
    assert events[-1].usage.total_tokens == 3


@pytest.mark.parametrize("status,code", [(301, "PROVIDER_UNAVAILABLE"), (401, "PROVIDER_AUTH_FAILED"), (402, "PROVIDER_COST_UNSAFE"), (403, "PROVIDER_AUTH_FAILED"), (429, "PROVIDER_RATE_LIMITED"), (503, "PROVIDER_UNAVAILABLE")])
def test_http_error_never_replays_or_leaks(request_data, status, code):
    transport, calls = mock_stream(b"private response body", status, {"Location": "https://other.example/"})
    with pytest.raises(RuntimeErrorCode, match="^" + code + "$"):
        asyncio.run(collect(transport, bound(request_data)))
    assert len(calls) == 1


def test_stream_cancellation_before_network(request_data):
    transport, calls = mock_stream()
    event = asyncio.Event()
    event.set()
    with pytest.raises(RuntimeErrorCode, match="PROVIDER_STREAM_CANCELLED"):
        asyncio.run(collect(transport, bound(request_data), event))
    assert not calls


@pytest.mark.parametrize("body,headers,code", [(b"data: [DONE]\n\n", None, "PROVIDER_STREAM_TRUNCATED"), (COMPATIBLE.replace(b'"cost":0', b'"cost":1'), None, "PROVIDER_COST_UNSAFE"), (COMPATIBLE, {"Content-Type": "application/json"}, "PROVIDER_STREAM_INVALID")])
def test_stream_validation(request_data, body, headers, code):
    transport, _ = mock_stream(body, headers=headers)
    with pytest.raises(RuntimeErrorCode, match=code):
        asyncio.run(collect(transport, bound(request_data)))


class QuotaRPC:
    def __init__(self, reserve="RESERVED", claim="CLAIMED", settle="SETTLED"):
        self.reserve, self.claim, self.settle = reserve, claim, settle
        self.calls = []

    async def call(self, name, params):
        action = params.get("p_action", "reserve")
        self.calls.append((action, params))
        return {"reserve": self.reserve, "claim": self.claim, "settle": self.settle, "cancel": "AMBIGUOUS"}[action]


def fresh_fixture(request):
    now = datetime.now(UTC)
    item = candidate(request)
    account = item.account.model_copy(update={"verified_at": now, "expires_at": now + timedelta(hours=1), "credential_verified_at": now, "credential_expires_at": now + timedelta(hours=1)})
    evidence = item.evidence.model_copy(update={"verified_at": now, "expires_at": now + timedelta(hours=1), "catalog_discovered_at": now})
    item = item.model_copy(update={"account": account, "evidence": evidence, "observed_at": now})
    ref = item.target.credential
    scope = HealthScope(provider_id=ref.provider_id, account_id=ref.account_id)
    state = transition_health(None, HealthEvent(scope=scope, credential_id=ref.credential_id, observed_at=now, kind="healthy"), now=now)
    return item, {scope: state}


def run_rehearsal(request, rpc, transport, broker=None, observations=True):
    item, health = fresh_fixture(request)
    return asyncio.run(rehearse_text_completion(request, (item,), health if observations else {}, quota=QuotaCoordinator(rpc), credentials=VaultCredentials(broker or Broker()), transport=transport))


def test_integrated_reserve_claim_decode_settle_and_redaction(request_data):
    rpc = QuotaRPC()
    transport, calls = mock_stream()
    result = run_rehearsal(request_data, rpc, transport)
    assert result.code == "SIMULATED_SETTLED" and result.text == "ok" and result.simulated
    assert [action for action, _ in rpc.calls] == ["reserve", "claim", "settle"] and len(calls) == 1
    assert rpc.calls[-1][1]["p_total_tokens"] == 3 and rpc.calls[-1][1]["p_cost_status"] == "zero_reported"
    assert "synthetic input" not in repr(rpc.calls) and "synthetic-secret" not in repr(rpc.calls)


@pytest.mark.parametrize("reserve", ["ALREADY_RESERVED", "FREE_CAPACITY_EXHAUSTED", "FORBIDDEN", "IDEMPOTENCY_CONFLICT"])
def test_reservation_denial_no_key_or_dispatch(request_data, reserve):
    rpc, broker = QuotaRPC(reserve=reserve), Broker()
    transport, calls = mock_stream()
    assert run_rehearsal(request_data, rpc, transport, broker).code == reserve
    assert not calls and not broker.calls and len(rpc.calls) == 1


def test_no_healthy_account_never_reserves(request_data):
    rpc = QuotaRPC()
    transport, calls = mock_stream()
    assert run_rehearsal(request_data, rpc, transport, observations=False).code == "FREE_CAPACITY_EXHAUSTED"
    assert not rpc.calls and not calls


def test_credential_failure_cancels_reservation(request_data):
    rpc = QuotaRPC()
    transport, calls = mock_stream()
    assert run_rehearsal(request_data, rpc, transport, Broker(None)).code == "CREDENTIAL_UNAVAILABLE"
    assert [action for action, _ in rpc.calls] == ["reserve", "cancel"] and not calls


@pytest.mark.parametrize("claim", ["ALREADY_CLAIMED", "unexpected"])
def test_ambiguous_claim_is_not_replayed(request_data, claim):
    rpc = QuotaRPC(claim=claim)
    transport, calls = mock_stream()
    result = run_rehearsal(request_data, rpc, transport)
    assert result.code in ("ALREADY_CLAIMED", "RESERVATION_OUTCOME_UNKNOWN")
    assert [action for action, _ in rpc.calls] == ["reserve", "claim"] and not calls


def test_failed_stream_preserves_ambiguous_accounting(request_data):
    rpc = QuotaRPC()
    transport, calls = mock_stream(status=503)
    result = run_rehearsal(request_data, rpc, transport)
    assert result.code == "PROVIDER_UNAVAILABLE" and result.text is None
    assert [action for action, _ in rpc.calls] == ["reserve", "claim", "cancel"] and len(calls) == 1


@pytest.mark.parametrize("body,settle", [(COMPATIBLE, "unexpected"), (COMPATIBLE.replace(b',"cost":0', b''), "AMBIGUOUS")])
def test_unknown_cost_or_settlement_never_returns_output(request_data, body, settle):
    rpc = QuotaRPC(settle=settle)
    transport, calls = mock_stream(body)
    result = run_rehearsal(request_data, rpc, transport)
    assert result.code == "ACCOUNTING_PENDING" and result.text is None
    assert [action for action, _ in rpc.calls] == ["reserve", "claim", "settle"] and len(calls) == 1
