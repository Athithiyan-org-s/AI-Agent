"""LangGraph scheduler over the same custom engine step and durable record boundary."""
import os
from typing import TypedDict
from collections.abc import Awaitable, Callable

from durable_worker import JobFailure


class GraphState(TypedDict):
    completed: int


async def drive_steps(count: int, execute_step: Callable[[], Awaitable[None]]):
    """No provider, tools, prompt, token or credentials in graph state.

    The existing step callback reauthorizes, reserves policy budget, executes,
    and commits a fenced durable step before advancing. An error never falls
    back to another driver or retries an uncertain side effect.
    """
    if type(count) is not int or not 1 <= count <= 25:
        raise JobFailure("INVALID_AGENT_PLAN")
    if os.getenv("THINKFRAME_LANGGRAPH_ENABLED") != "true":
        for _ in range(count):
            await execute_step()
        return
    # Do not allow optional cloud tracing to receive agent content.
    if any(os.getenv(name, "").lower() in {"1", "true", "yes"}
           for name in ("LANGSMITH_TRACING", "LANGCHAIN_TRACING_V2", "LANGCHAIN_TRACING")):
        raise JobFailure("EXTERNAL_AGENT_TRACING_DENIED")
    try:
        from langgraph.graph import StateGraph, START, END
    except ImportError:
        raise JobFailure("LANGGRAPH_UNAVAILABLE") from None

    async def step(state: GraphState) -> GraphState:
        if not 0 <= state["completed"] < count:
            raise JobFailure("INVALID_AGENT_GRAPH_STATE")
        await execute_step()
        return {"completed": state["completed"] + 1}

    def route(state: GraphState):
        return END if state["completed"] == count else "step"

    graph = StateGraph(GraphState)
    graph.add_node("step", step)
    graph.add_edge(START, "step")
    graph.add_conditional_edges("step", route, {"step": "step", END: END})
    result = await graph.compile().ainvoke({"completed": 0},
                                          config={"recursion_limit": count * 2 + 8})
    if result.get("completed") != count:
        raise JobFailure("INVALID_AGENT_GRAPH_STATE")
