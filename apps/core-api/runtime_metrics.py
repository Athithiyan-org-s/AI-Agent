"""Small process-local redacted metric registry; never labels with caller data."""
import hmac
import os
import re
from collections import defaultdict
from pathlib import Path
from threading import Lock

from fastapi import HTTPException, Request
from fastapi.responses import PlainTextResponse

_LOCK = Lock()
_COUNTS = defaultdict(int)
_SUMS = defaultdict(float)
_METHODS = {"GET", "POST", "PATCH", "PUT", "DELETE", "HEAD", "OPTIONS"}
_ROUTE = re.compile(r"/[a-zA-Z0-9_{}:/.-]{0,159}")
_BUCKETS = (0.01, 0.05, 0.1, 0.25, 0.5, 1, 2, 5, 15, 30, 60, float("inf"))


def observe_request(method, route, status, seconds):
    # Route templates come from FastAPI, never request.url.path.
    method = method if method in _METHODS else "OTHER"
    route = route if isinstance(route, str) and _ROUTE.fullmatch(route) else "unmatched"
    category = f"{status // 100}xx" if type(status) is int and 100 <= status <= 599 else "5xx"
    with _LOCK:
        key = (method, route, category)
        if key not in _SUMS and len(_SUMS) >= 256:
            key = ("OTHER", "overflow", category)
        _SUMS[key] += max(0.0, min(seconds, 600.0))
        for bound in _BUCKETS:
            if seconds <= bound:
                _COUNTS[(key, bound)] += 1


def render():
    with _LOCK:
        sums = dict(_SUMS)
        counts = dict(_COUNTS)
    lines = ["# HELP thinkframe_core_request_seconds Core handler latency through response headers.",
             "# TYPE thinkframe_core_request_seconds histogram"]
    for key in sorted(sums):
        method, route, category = key
        labels = f'method="{method}",route="{route}",status="{category}"'
        for bound in _BUCKETS:
            tag = "+Inf" if bound == float("inf") else str(bound)
            lines.append(f'thinkframe_core_request_seconds_bucket{{{labels},le="{tag}"}} {counts.get((key,bound),0)}')
        lines.append(f"thinkframe_core_request_seconds_sum{{{labels}}} {sums[key]:.6f}")
        lines.append(f"thinkframe_core_request_seconds_count{{{labels}}} {counts.get((key,float('inf')),0)}")
    return "\n".join(lines) + "\n"


def install_metrics(app):
    @app.get("/internal/metrics", include_in_schema=False)
    async def metrics(request: Request):
        if os.getenv("THINKFRAME_METRICS_ENABLED") != "true":
            raise HTTPException(404, "NOT_FOUND")
        if request.client is None or request.client.host not in {"127.0.0.1", "::1"}:
            raise HTTPException(403, "Forbidden")
        try:
            with Path(os.environ["THINKFRAME_METRICS_TOKEN_FILE"]).open("rb") as stream:
                key = stream.read(257).strip()
            if not 32 <= len(key) <= 256 or not re.fullmatch(rb"[A-Za-z0-9_-]+", key):
                raise ValueError
        except (KeyError, OSError, ValueError):
            raise HTTPException(503, "Metrics unavailable") from None
        values = request.headers.getlist("authorization")
        if len(values) != 1 or not hmac.compare_digest(values[0].encode(), b"Bearer " + key):
            raise HTTPException(401, "Unauthorized")
        return PlainTextResponse(render(), media_type="text/plain; version=0.0.4",
                                 headers={"Cache-Control": "no-store"})
