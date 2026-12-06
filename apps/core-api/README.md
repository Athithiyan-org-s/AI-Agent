# Python core API

The first incremental backend migration. Python 3.13 and FastAPI, with
Supabase Auth and row-level security remaining authoritative.

## Local development

From this directory, create and activate a Python 3.13 virtual environment:

```sh
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m pip check
python -m pytest -q
```

Set SUPABASE_URL to the development Supabase origin and SUPABASE_PUBLIC_KEY
to its publishable (or legacy anon) key using your local secret configuration.
Never use a service-role key. Start the private service:

```sh
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

For local testing, set PYTHON_CORE_URL to http://127.0.0.1:8000 in the
Next.js server environment and restart it. The profile page will use the
Python profile read through the existing BFF. Leave the setting empty to
continue using the TypeScript implementation.

- GET /health: process liveness.
- GET /ready: checks public-key Data API availability.
- GET /v1/profile: validates the user token and reads only that user's
  profile, returning the existing profile response contract.

There are no public provider or agent execution endpoints yet. No hosted
database modifications are required. See the
[architecture migration plan](../../docs/architecture/PYTHON_FIRST_MIGRATION.md).

## Workspace read migration

GET /v1/workspaces returns the same active membership list as the existing
web API. PYTHON_CORE_URL enables both profile and workspace reads; writes,
invitations, avatar operations and session callbacks remain in TypeScript.
The service uses the verified caller's JWT and RLS, validates the embedded
workspace relation, strips upstream user IDs and rejects partial lists
rather than silently truncating above 1,000 memberships.

The database CI workflow runs integration_check.py against disposable
Supabase with two synthetic accounts. This script must never run against
hosted data; it checks the GitHub-hosted runner and loopback API origin.
