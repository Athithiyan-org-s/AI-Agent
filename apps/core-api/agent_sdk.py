"""Optional Pydantic AI SDK bridge. All provider requests stay in the governed gateway."""
import os

from durable_worker import JobFailure
from provider_contracts import ExecutionRequest, ExecutionResponse


class SDKGateway:
    """Use the SDK for one text step, without allowing SDK provider selection or tools."""

    def __init__(self, gateway):
        self._gateway = gateway

    async def execute(self, request: ExecutionRequest) -> ExecutionResponse:
        if os.getenv("PYTHON_AGENT_SDK_ENABLED") != "true":
            return await self._gateway.execute(request)
        try:
            from pydantic_ai import Agent
            from pydantic_ai.messages import ModelResponse, TextPart
            from pydantic_ai.models.function import FunctionModel
            from pydantic_ai.usage import UsageLimits
        except ImportError:
            raise JobFailure("AGENT_SDK_UNAVAILABLE") from None
        request = ExecutionRequest.model_validate(request.model_dump())
        response = None
        started = False

        async def call_bound_model(_messages, _info):
            nonlocal response, started
            if started:
                raise JobFailure("AGENT_SDK_REPEAT_DENIED")
            started = True
            # Ignore SDK-generated messages; the immutable preauthorized request
            # is the sole source of provider, credential, user and message data.
            response = await self._gateway.execute(request)
            return ModelResponse(parts=[TextPart(content=response.text)])

        # No SDK provider plugins, credentials, tools, retries or fallback.
        agent = Agent(FunctionModel(call_bound_model), output_type=str, retries=0,
                      instrument=False)
        result = await agent.run("Execute the bound text step.",
                                 usage_limits=UsageLimits(request_limit=1, tool_calls_limit=0))
        if response is None or result.output != response.text:
            raise JobFailure("INVALID_AGENT_SDK_OUTPUT")
        return response
