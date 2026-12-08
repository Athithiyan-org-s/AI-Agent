# Python public web preview

This is the first implementation slice for
[ADR-009](../../docs/architecture/adr/ADR-009-no-typescript.md). It uses the
existing Python requirements and runs independently from the private core API.

From apps/core-api, using the existing Python 3.13 environment:

    python -m uvicorn public_web:app --host 127.0.0.1 --port 8010

Open http://127.0.0.1:8010 for the standalone public landing page and assets.
Login and signup are intentionally not implemented by this preview process.

To preview the page and preserve the existing authentication links, run the
current Next.js development server separately with PYTHON_WEB_PREVIEW=1
in its server environment. Then open its usual local address. The opt-in
rewrite forwards only the landing and its stylesheet to the fixed local
Python origin. The existing brand asset, login, signup, auth and application
routes remain handled by Next.js. Unset PYTHON_WEB_PREVIEW and restart
the development server to roll back. The rewrite is disabled in production.

The public Python process does not read user sessions or credentials, and
must not be confused with or expose the private domain API. No production
routing or hosted Supabase settings change.

Checks:

    python -m pytest -q tests/test_public_web.py

The standalone HTTP checks passed in an isolated local Python environment;
the Next.js proxy and browser visual parity remain unverified.
