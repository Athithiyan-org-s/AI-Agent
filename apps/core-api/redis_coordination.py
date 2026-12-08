"""Redis is an optional wake-up hint, never a queue, lease or permission authority."""
import asyncio
import os
import re
from contextlib import asynccontextmanager, suppress
from time import monotonic

SOCKET = "/run/thinkframe/redis/redis.sock"


def enabled():
    return os.getenv("THINKFRAME_REDIS_ENABLED") == "true"


def _channel():
    namespace = os.getenv("THINKFRAME_REDIS_NAMESPACE", "local")
    if not re.fullmatch(r"[a-z0-9-]{1,40}", namespace):
        raise ValueError("Invalid coordination namespace")
    return f"thinkframe:{namespace}:job-wakeup:v1"


@asynccontextmanager
async def _connection():
    from redis.asyncio import Redis
    client = Redis(unix_socket_path=SOCKET, socket_connect_timeout=0.2,
                   socket_timeout=6, max_connections=2, decode_responses=False)
    try:
        yield client
    finally:
        with suppress(Exception):
            await client.aclose()


async def signal_job():
    """After a confirmed database commit, signal without payload or authority."""
    if not enabled():
        return
    try:
        async with asyncio.timeout(0.2), _connection() as client:
            # One bounded item. TTL prevents a stale hint after service restart.
            async with client.pipeline(transaction=True) as pipe:
                pipe.lpush(_channel(), b"wake")
                pipe.ltrim(_channel(), 0, 0)
                pipe.expire(_channel(), 10)
                await pipe.execute()
    except Exception:
        # A missed signal never makes a committed SQL operation fail.
        pass


async def wait_for_job(stop: asyncio.Event, delay: float):
    """Always return to the authoritative PostgreSQL claim within delay."""
    if not 0.1 <= delay <= 5:
        raise ValueError("Invalid poll delay")
    started = monotonic()

    async def wait_redis():
        try:
            async with asyncio.timeout(delay), _connection() as client:
                await client.blpop(_channel(), timeout=delay)
                return True
        except Exception:
            return False

    if enabled():
        signal = asyncio.create_task(wait_redis())
        stopping = asyncio.create_task(stop.wait())
        try:
            done, _ = await asyncio.wait((signal, stopping), timeout=delay,
                                         return_when=asyncio.FIRST_COMPLETED)
            if stopping in done or (signal in done and signal.result()):
                return
        finally:
            for task in (signal, stopping):
                if not task.done():
                    task.cancel()
            await asyncio.gather(signal, stopping, return_exceptions=True)
    remaining = delay - (monotonic() - started)
    if remaining > 0 and not stop.is_set():
        with suppress(TimeoutError):
            await asyncio.wait_for(stop.wait(), timeout=remaining)
