"""Start the independent ThinkFrame Python runtime on loopback, without pnpm."""

import argparse
import os
import signal
import socket
import shutil
import subprocess
import sys
import time
from pathlib import Path

import httpx

from runtime_profiles import profiles

CORE = Path(__file__).resolve().parents[1] / "apps" / "core-api"


def port(value):
    number = int(value)
    if not 1024 <= number <= 65535:
        raise argparse.ArgumentTypeError("Use a port between 1024 and 65535")
    return number


def arguments(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--landing-only", action="store_true", help="Public landing and assets only; no Auth or core")
    parser.add_argument("--web-port", type=port, default=8010)
    parser.add_argument("--core-port", type=port, default=8000)
    parser.add_argument("--enable-workspace-writes", action="store_true", help="Enable private core profile/workspace mutations against disposable local data")
    parser.add_argument("--client", choices=("python", "next"), default="python",
                        help="Python-rendered UI or retained interactive Next.js client")
    parser.add_argument("--next-port", type=port, default=3000)
    parser.add_argument("--semantic", action="store_true", help="Start the local embedding model and durable knowledge worker")
    parser.add_argument("--maintenance", action="store_true", help="Start the isolated maintenance API; does not invoke jobs")
    parser.add_argument("--maintenance-port", type=port, default=8020)
    parser.add_argument("--enable-invitations", action="store_true", help="Enable local manual invitation links; no email delivery")
    parser.add_argument("--gemini-connection", action="store_true", help="Enable configured Gemini BYOK credential management; never inference")
    parser.add_argument("--local-model", action="store_true", help="Enable an operator-provisioned loopback model; no model download")
    parser.add_argument("--local-durable", action="store_true", help="Start the separate local chat/team worker")
    parser.add_argument("--langgraph", action="store_true", help="Use LangGraph scheduling for the local team worker")
    parser.add_argument("--workflows", action="store_true", help="Start the pure-tool workflow worker; requires existing Rust socket")
    parser.add_argument("--workflow-schedules", action="store_true", help="Enable bounded pure-tool scheduled runs")
    parser.add_argument("--approvals", action="store_true", help="Enable exact-content knowledge sharing approvals")
    parser.add_argument("--redis-wakeup", action="store_true", help="Use the existing local Unix Redis wakeup socket")
    args = parser.parse_args(argv)
    if args.workflow_schedules and not args.workflows:
        parser.error('--workflow-schedules requires --workflows')
    if args.local_durable and not args.local_model:
        parser.error("--local-durable requires --local-model")
    if args.langgraph and not args.local_durable:
        parser.error("--langgraph requires --local-durable")
    if args.redis_wakeup and not (args.semantic or args.local_durable or args.workflows):
        parser.error("--redis-wakeup requires a worker profile")
    if args.landing_only and (args.enable_workspace_writes or args.enable_invitations or args.semantic
                              or args.maintenance or args.gemini_connection or args.local_model
                              or args.local_durable or args.langgraph or args.workflows or args.approvals
                              or args.redis_wakeup or args.client != "python"):
        parser.error("Optional services require the authenticated local runtime")
    ports = [args.web_port]
    if not args.landing_only:
        ports.append(args.core_port)
    if args.client == "next":
        ports.append(args.next_port)
    if args.semantic:
        ports.append(8030)
    if args.maintenance:
        ports.append(args.maintenance_port)
    if len(set(ports)) != len(ports):
        parser.error("Service ports must differ")
    args.ports = ports
    return args


def environment(args, source=None):
    """Compatibility helper for the standalone Python frontend environment."""
    return profiles(args, source)["web"]


def require_port(number):
    try:
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", number))
    except OSError:
        raise RuntimeError(f"Local port {number} is already in use") from None


def start(module, number, env):
    return subprocess.Popen([sys.executable, "-m", "uvicorn", module, "--host", "127.0.0.1", "--port", str(number),
                             "--workers", "1", "--no-access-log", "--no-proxy-headers"], cwd=CORE, env=env)


def ready(process, number, path, check, *, seconds=30):
    deadline = time.monotonic() + seconds
    with httpx.Client(timeout=2, trust_env=False, follow_redirects=False) as client:
        while time.monotonic() < deadline:
            if process.poll() is not None:
                raise RuntimeError(f"Python service on port {number} stopped during startup")
            try:
                response = client.get(f"http://127.0.0.1:{number}{path}")
                if response.status_code == 200 and check(response):
                    return
            except (httpx.HTTPError, ValueError):
                pass
            time.sleep(0.25)
    raise RuntimeError(f"Python service on port {number} did not become ready; verify local configuration")


def start_worker(module, env):
    return subprocess.Popen([sys.executable, "-m", module], cwd=CORE, env=env)


def start_next(number, env):
    # Invoke Node directly rather than a Windows shell/batch command.
    node = shutil.which("node", path=env.get("PATH", env.get("Path")))
    web = CORE.parent / "web"
    cli = web / "node_modules" / "next" / "dist" / "bin" / "next"
    if not node or not cli.is_file():
        raise RuntimeError("Install the retained frontend dependencies before using --client next")
    # Next.js loads local dotenv files itself. Do not claim process isolation
    # if those files can reintroduce the parent application's secrets.
    if any((web / name).exists() for name in (".env", ".env.local", ".env.development", ".env.development.local")):
        raise RuntimeError("Move retained web dotenv settings to the parent environment for the isolated launcher")
    return subprocess.Popen([node, str(cli), "dev", "--hostname", "127.0.0.1",
                             "--port", str(number)], cwd=web, env=env)


def stop(processes):
    for process in reversed(processes):
        if process.poll() is None:
            process.terminate()
    for process in reversed(processes):
        try:
            process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            process.kill()
            process.wait()


def interrupt(_signal, _frame):
    raise KeyboardInterrupt


def main(argv=None):
    args = arguments(argv)
    processes = []
    signal.signal(signal.SIGTERM, interrupt)
    try:
        environments = profiles(args)
        for number in args.ports:
            require_port(number)
        if not args.landing_only:
            core = start("main:app", args.core_port, environments["core"])
            processes.append(core)
            ready(core, args.core_port, "/ready", lambda response: response.json() == {"status": "ready"})
        if args.semantic:
            embeddings = start("semantic_service:app", 8030, environments["embeddings"])
            processes.append(embeddings)
            ready(embeddings, 8030, "/health", lambda response: response.json().get("status") == "ready", seconds=180)
            processes.append(start_worker("semantic_worker", environments["knowledge-worker"]))
        if args.local_durable:
            processes.append(start_worker("local_run_worker", environments["local-worker"]))
        if args.workflows:
            processes.append(start_worker("workflow_worker", environments["workflow-worker"]))
        if args.maintenance:
            maintenance = start("maintenance_api:app", args.maintenance_port, environments["maintenance"])
            processes.append(maintenance)
            ready(maintenance, args.maintenance_port, "/health", lambda response: response.json().get("status") == "ready")
        web = start("public_web:app" if args.landing_only else "python_web:app", args.web_port, environments["web"])
        processes.append(web)
        ready(web, args.web_port, "/" if args.landing_only else "/health",
              lambda response: "ThinkFrame" in response.text if args.landing_only else response.json().get("service") == "python-web-preview")
        if args.client == "next":
            frontend = start_next(args.next_port, environments["next"])
            processes.append(frontend)
            ready(frontend, args.next_port, "/", lambda response: response.status_code == 200, seconds=120)
            print(f"ThinkFrame retained frontend, Python backend: http://127.0.0.1:{args.next_port}", flush=True)
        print(f"ThinkFrame Python runtime: http://127.0.0.1:{args.web_port}", flush=True)
        while all(process.poll() is None for process in processes):
            time.sleep(0.5)
        raise RuntimeError("A Python service stopped unexpectedly")
    except KeyboardInterrupt:
        return 0
    except (RuntimeError, OSError) as exc:
        # No child environment or credentials are printed.
        print(str(exc), file=sys.stderr)
        return 1
    finally:
        stop(processes)


if __name__ == "__main__":
    sys.exit(main())
