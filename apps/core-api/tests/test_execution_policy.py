import asyncio
from datetime import UTC, datetime, timedelta
from uuid import uuid4

import pytest

from execution_policy import AccountEvidence, FreeExecutionPolicy, ModelEvidence, QuotaCoordinator, evaluate_eligibility
from provider_contracts import CredentialReference, ExecutionRequest, Message, ModelReference, TokenUsage


@pytest.fixture
def evidence():
    now = datetime.now(UTC)
    account_id, credential_id = uuid4(), uuid4()
    request = ExecutionRequest(request_id=uuid4(), workspace_id=uuid4(), user_id=uuid4(), model=ModelReference(provider_id="openrouter", model_id="fixture/model:free"), messages=(Message(role="user", content="synthetic fixture"),), max_output_tokens=32, credential=CredentialReference(account_id=account_id, credential_id=credential_id, provider_id="openrouter"))
    account = AccountEvidence(account_id=account_id, provider_id="openrouter", enabled=True, free_only_confirmed=True, no_payment_required=True, paid_overage_disabled=True, auto_topup_disabled=True, verified_at=now, expires_at=now + timedelta(hours=1), credential_id=credential_id, credential_verified_at=now, credential_expires_at=now + timedelta(hours=1))
    model = ModelEvidence(account_id=account_id, provider_id="openrouter", model_id=request.model.model_id, catalog_discovered_at=now, zero_price_candidate=True, access_class="limited_free", enabled=True, callable_verified=True, pricing_zero=True, terms_approved=True, data_policy_approved=True, verified_at=now, expires_at=now + timedelta(hours=1))
    return request, account, model, now


def test_eligibility_does_not_authorize_execution(evidence):
    request, account, model, now = evidence
    result = evaluate_eligibility(request, account, model, now=now)
    assert result.state == "verified_free_eligible" and not result.executable
    assert not asyncio.run(FreeExecutionPolicy().authorize(request)).allowed


@pytest.mark.parametrize("field", ["enabled", "free_only_confirmed", "no_payment_required", "paid_overage_disabled", "auto_topup_disabled"])
def test_account_evidence_denies_unknown_or_false(evidence, field):
    request, account, model, now = evidence
    assert evaluate_eligibility(request, account.model_copy(update={field: False}), model, now=now).state == "zero_price_candidate"


@pytest.mark.parametrize("field", ["enabled", "callable_verified", "pricing_zero", "terms_approved", "data_policy_approved"])
def test_model_evidence_is_required(evidence, field):
    request, account, model, now = evidence
    assert not evaluate_eligibility(request, account, model.model_copy(update={field: False}), now=now).executable
    assert evaluate_eligibility(request, account, model.model_copy(update={field: False}), now=now).state == "zero_price_candidate"


@pytest.mark.parametrize("kind", ["trial", "local", "paid", "unknown"])
def test_excluded_access_classes(evidence, kind):
    request, account, model, now = evidence
    assert evaluate_eligibility(request, account, model.model_copy(update={"access_class": kind}), now=now).state == "zero_price_candidate"


def test_stale_future_and_mismatched_evidence(evidence):
    request, account, model, now = evidence
    for changes in ({"credential_id": uuid4()}, {"account_id": uuid4()}, {"expires_at": now}, {"verified_at": now - timedelta(days=2)}, {"credential_verified_at": now + timedelta(seconds=1)}, {"credential_expires_at": now}):
        assert evaluate_eligibility(request, account.model_copy(update=changes), model, now=now).state == "zero_price_candidate"
    for timestamp in (now - timedelta(minutes=16), now + timedelta(seconds=1)):
        assert evaluate_eligibility(request, account, model.model_copy(update={"catalog_discovered_at": timestamp}), now=now).state == "discovered"
    assert evaluate_eligibility(request, None, model, now=now).state == "zero_price_candidate"
    assert evaluate_eligibility(request, account, None, now=now).state == "discovered"


class FakeRPC:
    def __init__(self, result):
        self.result = result
        self.calls = []

    async def call(self, name, parameters):
        self.calls.append((name, parameters))
        if isinstance(self.result, Exception):
            raise self.result
        return self.result


@pytest.mark.parametrize("code", ["RESERVED", "ALREADY_RESERVED", "IDEMPOTENCY_CONFLICT", "FREE_CAPACITY_EXHAUSTED", "FORBIDDEN"])
def test_atomic_rpc_mapping_without_execution_permission(evidence, code):
    request, account, model, _ = evidence
    rpc = FakeRPC(code)
    result = asyncio.run(QuotaCoordinator(rpc).reserve(request, account, model))
    assert result.code == code and not result.executable
    assert len(rpc.calls) == 1 and rpc.calls[0][0] == "reserve_ai_free_execution"
    assert rpc.calls[0][1]["p_credential_id"] == str(account.credential_id)
    assert "synthetic fixture" not in str(rpc.calls)


def test_unverified_never_reserves(evidence):
    request, account, model, _ = evidence
    rpc = FakeRPC("RESERVED")
    assert asyncio.run(QuotaCoordinator(rpc).reserve(request, account, model.model_copy(update={"terms_approved": False}))).code == "FREE_PROVIDER_NOT_VERIFIED"
    assert not rpc.calls


@pytest.mark.parametrize("outcome", [TimeoutError(), RuntimeError("private database error"), "unexpected"])
def test_ambiguous_result_is_not_retried(evidence, outcome):
    request, account, model, _ = evidence
    rpc = FakeRPC(outcome)
    result = asyncio.run(QuotaCoordinator(rpc).reserve(request, account, model))
    assert result.code == "RESERVATION_OUTCOME_UNKNOWN" and not result.executable and len(rpc.calls) == 1


@pytest.mark.parametrize("action,code", [("claim", "CLAIMED"), ("claim", "ALREADY_CLAIMED"), ("cancel", "AMBIGUOUS"), ("expire", "EXPIRED"), ("settle", "SETTLED"), ("reconcile", "SETTLED")])
def test_lifecycle_calls_are_bound_and_never_grants(evidence, action, code):
    request, account, _, _ = evidence
    rpc = FakeRPC(code)
    usage = TokenUsage(2, 1, 3, "zero_reported") if action in ("settle", "reconcile") else None
    result = asyncio.run(QuotaCoordinator(rpc).transition(request, action, usage=usage, reconciliation_id=uuid4() if action == "reconcile" else None))
    assert result.code == code and not result.executable
    name, params = rpc.calls[0]
    assert name == "transition_ai_free_execution" and params["p_action"] == action
    assert params["p_account_id"] == str(account.account_id)
    assert params["p_request_id"] == str(request.request_id)


def test_invalid_usage_does_not_call_rpc(evidence):
    request, _, _, _ = evidence
    rpc = FakeRPC("SETTLED")
    result = asyncio.run(QuotaCoordinator(rpc).transition(request, "settle", usage=TokenUsage(2, -1, 3)))
    assert result.code == "INVALID_REQUEST" and not rpc.calls
