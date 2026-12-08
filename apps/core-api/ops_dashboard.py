"""Local-only, read-only operator dashboard. No database or provider access."""
import asyncio
import base64
import hmac
import html
import math
import os
import re
from contextlib import asynccontextmanager
from time import monotonic

import httpx
from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, PlainTextResponse

from worker_observability import token

TARGETS = {"core": 8000, "gateway": 8080, "knowledge": 8061,
           "local": 8062, "workflows": 8063, "gemini": 8064}
METRIC = re.compile(r"([a-z_][a-z0-9_]*)(?:\{([A-Za-z0-9_=\".,+/{\}:\-]+)\})? ([0-9.eE+\-]+)")
STATUS = re.compile(r'(?:^|,)status="([1-5]xx)"(?:,|$)')
OUTCOME = re.compile(r'(?:^|,)outcome="([A-Za-z_]+)"(?:,|$)')
MAX_BYTES = 512 * 1024


def parse_metrics(raw, name):
    values = {}
    prefix = f"thinkframe_{'worker' if name not in ('core','gateway') else name}_"
    for line in raw.decode("ascii").splitlines():
        if not line or line.startswith("#"):
            continue
        match = METRIC.fullmatch(line)
        if not match or not match[1].startswith(prefix):
            continue
        metric, labels = match[1], match[2] or ""
        value = float(match[3])
        if not math.isfinite(value) or abs(value) > 1e16 or (value < 0 and metric != "thinkframe_worker_last_poll_age_seconds"):
            raise ValueError("Invalid metric")
        key = (metric, labels)
        if key in values or len(values) >= 4096:
            raise ValueError("Invalid metric set")
        values[key] = value
    # An idle core may not yet have recorded a request, unlike the gateway/worker.
    if not values and name != "core":
        raise ValueError("No metrics")
    if name == "core" and b"# TYPE thinkframe_core_request_seconds histogram" not in raw:
        raise ValueError("Unexpected exporter")
    return values


def total(sample, metric, selector=None, allowed=None):
    return sum(v for (key, labels), v in sample.items() if key == metric and
               (selector is None or ((match := selector.search(labels)) is not None and match[1] in allowed)))


def aggregate(name, values):
    if name in ("core", "gateway"):
        count_metric = "thinkframe_core_request_seconds_count" if name == "core" else "thinkframe_gateway_requests_total"
        time_metric = "thinkframe_core_request_seconds_sum" if name == "core" else "thinkframe_gateway_request_milliseconds_total"
        return {"requests": total(values, count_metric),
                "errors": total(values,count_metric,STATUS,{"5xx"}),
                "duration":total(values,time_metric)/(1 if name=="core" else 1000)}
    return {"attempts":total(values,"thinkframe_worker_attempts_total"),
            "attention":total(values,"thinkframe_worker_attempts_total",OUTCOME,
                {"FAILED","RECONCILIATION_REQUIRED","OUTCOME_UNKNOWN","LOST","lease_lost","interrupted"}),
            "poll_errors":total(values,"thinkframe_worker_polls_total",OUTCOME,{"unavailable"}),
            "polls":total(values,"thinkframe_worker_polls_total"),
            "active":total(values,"thinkframe_worker_active"),
            "age":total(values,"thinkframe_worker_last_poll_age_seconds"),
            "uptime":total(values,"thinkframe_worker_uptime_seconds")}


async def scrape(client, name, key):
    try:
        async with asyncio.timeout(3):
            async with client.stream("GET", f"http://127.0.0.1:{TARGETS[name]}/internal/metrics",
                                     headers={"Authorization":"Bearer "+key.decode("ascii")}) as response:
                response.raise_for_status()
                raw = bytearray()
                async for chunk in response.aiter_bytes():
                    raw.extend(chunk)
                    if len(raw)>MAX_BYTES:
                        raise ValueError("Metric response too large")
        return aggregate(name,parse_metrics(bytes(raw),name))
    except (TimeoutError,httpx.HTTPError,ValueError,UnicodeError):
        return None


def describe(name, current, prior):
    if current is None:
        return "Unavailable", "No authenticated metric sample", "Exporter unavailable"
    if prior is None:
        return "Ready", "Baseline collected; refresh for interval changes", ""
    if name in ("core","gateway"):
        keys=("requests","errors","duration")
        if any(current[k]<prior[k] for k in keys):
            return "Ready","Counters reset; collecting new baseline",""
        n=current["requests"]-prior["requests"]
        errors=current["errors"]-prior["errors"]
        mean=(current["duration"]-prior["duration"])/n if n else 0
        alert=[]
        if n>=10 and errors/n>=0.05:
            alert.append("5xx ratio at least 5%")
        if n>=10 and mean>=2:
            alert.append("Mean request latency at least 2 s")
        return "Ready",f"{n:.0f} requests; {errors:.0f} server errors; {mean:.3f} s mean", "; ".join(alert)
    keys=("attempts","attention","poll_errors","polls","uptime")
    if any(current[k]<prior[k] for k in keys):
        return "Ready","Worker restarted; collecting new baseline",""
    attempts=current["attempts"]-prior["attempts"]
    attention=current["attention"]-prior["attention"]
    errors=current["poll_errors"]-prior["poll_errors"]
    alerts=[]
    if attention:
        alerts.append("Attempt requires operator attention")
    if errors:
        alerts.append("Database polling unavailable during interval")
    if not current["active"] and current["age"]>30:
        alerts.append("Idle worker polling stalled")
    return "Ready",f"{attempts:.0f} attempts; {current['active']:.0f} active; {errors:.0f} poll errors","; ".join(alerts)


@asynccontextmanager
async def lifespan(app):
    names=os.getenv("THINKFRAME_OPS_WORKERS","").split(",")
    names=[n.strip() for n in names if n.strip()]
    if len(set(names))!=len(names) or not set(names)<=set(TARGETS)-{"core","gateway"}:
        raise RuntimeError("Invalid worker selection")
    app.state.names=("core","gateway",*names)
    app.state.scrape_key=token(os.environ["THINKFRAME_METRICS_TOKEN_FILE"])
    app.state.operator_key=token(os.environ["THINKFRAME_OPS_TOKEN_FILE"])
    if hmac.compare_digest(app.state.scrape_key,app.state.operator_key):
        raise RuntimeError("Operator and scrape tokens must differ")
    app.state.lock=asyncio.Lock()
    app.state.previous={}
    app.state.view=[]
    app.state.sampled=0.0
    yield


app=FastAPI(lifespan=lifespan,docs_url=None,redoc_url=None,openapi_url=None)


@app.get("/",response_class=HTMLResponse)
async def dashboard(request: Request):
    headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff",
             "Referrer-Policy":"no-referrer","X-Frame-Options":"DENY",
             "Content-Security-Policy":"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'"}
    if request.client is None or request.client.host!="127.0.0.1" or request.headers.get("host")!="127.0.0.1:8060" or request.url.query:
        return PlainTextResponse("Forbidden",403,headers=headers)
    auth=request.headers.getlist("authorization")
    expected=b"Basic "+base64.b64encode(b"operator:"+app.state.operator_key)
    if len(auth)!=1 or not hmac.compare_digest(auth[0].encode(),expected):
        return PlainTextResponse("Operator authentication required",401,
            headers={**headers,"WWW-Authenticate":'Basic realm="ThinkFrame local operations", charset="UTF-8"'})
    async with app.state.lock:
        if monotonic()-app.state.sampled>=5 or not app.state.view:
            async with httpx.AsyncClient(trust_env=False,follow_redirects=False,timeout=3) as client:
                results=await asyncio.gather(*(scrape(client,n,app.state.scrape_key) for n in app.state.names))
            view=[]
            for name,current in zip(app.state.names,results):
                view.append((name,*describe(name,current,app.state.previous.get(name))))
            app.state.previous={n:r for n,r in zip(app.state.names,results) if r is not None}
            app.state.view=view
            app.state.sampled=monotonic()
        rows="".join("<tr>"+"".join("<td>"+html.escape(str(x))+"</td>" for x in row)+"</tr>" for row in app.state.view)
    return HTMLResponse("""<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width"><title>ThinkFrame operations</title>
<style>body{font:16px system-ui,sans-serif;margin:2rem;color:#172033;background:#f7f8fa}
main{max-width:70rem;margin:auto}table{border-collapse:collapse;width:100%;background:white}
td,th{text-align:left;padding:.8rem;border-bottom:1px solid #d7dce3}
a{color:#174ea6}p{line-height:1.5}div{overflow-x:auto}</style>
<main><h1>ThinkFrame operations</h1><p>Authenticated local metrics only. Ready means the exporter responded,
not that inference, database writes, or external services are verified.</p>
<p><a href="/">Refresh snapshot</a> (minimum interval: 5 seconds)</p>
<div><table><thead><tr><th>Service</th><th>Exporter</th><th>Since last sample</th><th>Alerts</th></tr></thead><tbody>"""
        +rows+"""</tbody></table></div><p>Thresholds: 5% server errors or 2-second mean latency over at least 10 requests;
worker attempt and poll failures; idle polling stalled after 30 seconds. No external alert delivery or durable monitoring history.</p></main></html>""",headers=headers)
