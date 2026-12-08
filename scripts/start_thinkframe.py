"""Start the independent ThinkFrame Python runtime on loopback, without pnpm."""

import argparse
import os
import signal
import socket
import subprocess
import sys
import time
from pathlib import Path
from urllib.parse import urlsplit

import httpx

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
    args = parser.parse_args(argv)
    if not args.landing_only and args.web_port == args.core_port:
        parser.error("Web and core ports must differ")
    if args.landing_only and args.enable_workspace_writes:
        parser.error("Workspace writes require the full local runtime")
    return args


def environment(args, source=None):
    env = dict(os.environ if source is None else source)
    env.update(PYTHON_WEB_ORIGIN=f"http://127.0.0.1:{args.web_port}",
               PYTHON_WEB_CORE_URL=f"http://127.0.0.1:{args.core_port}",
               PYTHON_DASHBOARD_READS_ENABLED="true", PYTHON_WORKSPACE_READS_ENABLED="true",
               PYTHON_ACTIVITY_READS_ENABLED="true", PYTHON_ORG_ACTIVITY_READS_ENABLED="true",
               PYTHON_USAGE_READS_ENABLED="true", PYTHON_CORE_WRITES_ENABLED="true" if args.enable_workspace_writes else "false",
               PYTHON_WORKSPACE_MUTATIONS_ENABLED="true" if args.enable_workspace_writes else "false",
               PYTHON_OFFLINE_EXECUTION_ENABLED="false", PYTHON_GEMINI_BYOK_ENABLED="false",
               PYTHON_MODEL_HUB_ENABLED="false", PYTHON_MODEL_HUB_PREFERENCES_ENABLED="false",
               PYTHON_WEB_INVITATIONS_ENABLED="false")
    if args.landing_only:
        return env
    try:
        origin = urlsplit(env.get("SUPABASE_URL", ""))
        if (origin.scheme != "http" or origin.hostname not in ("127.0.0.1", "localhost") or not origin.port
                or origin.username or origin.password or origin.path or origin.query or origin.fragment
                or not env.get("SUPABASE_PUBLIC_KEY")):
            raise ValueError
    except ValueError:
        raise RuntimeError("Set SUPABASE_URL to a local HTTP origin and SUPABASE_PUBLIC_KEY to the local public key first") from None
    return env


def require_port(number):
    try:
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", number))
    except OSError:
        raise RuntimeError(f"Local port {number} is already in use") from None


def start(module, number, env):
    return subprocess.Popen([sys.executable, "-m", "uvicorn", module, "--host", "127.0.0.1", "--port", str(number),
                             "--workers", "1", "--no-access-log", "--no-proxy-headers"], cwd=CORE, env=env)


def ready(process, number, path, check):
    deadline = time.monotonic() + 30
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
        env = environment(args)
        require_port(args.web_port)
        if not args.landing_only:
            require_port(args.core_port)
            core = start("main:app", args.core_port, env)
            processes.append(core)
            ready(core, args.core_port, "/ready", lambda response: response.json() == {"status": "ready"})
        web = start("public_web:app" if args.landing_only else "python_web:app", args.web_port, env)
        processes.append(web)
        ready(web, args.web_port, "/" if args.landing_only else "/health",
              lambda response: "ThinkFrame" in response.text if args.landing_only else response.json().get("service") == "python-web-preview")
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
