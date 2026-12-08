# Python web migration preview

Status: **Implemented candidate, not full parity or production acceptance.**

The independent Python web entrypoint uses the existing pinned Python
requirements. It does not mount the private core API and does not forward
requests to legacy Next.js. The older landing-only preview is retained
for rollback.

## Windows PowerShell local development

Run from the repository root, with disposable local Supabase already
running and its public/anon key available. Never use a service-role key.

Create the virtual environment once from `apps/core-api` and install
the pinned requirements:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

In the first terminal:

```powershell
cd apps/core-api
$env:SUPABASE_URL = "http://127.0.0.1:55433"
$env:SUPABASE_PUBLIC_KEY = "<local public key>"
$env:PYTHON_DASHBOARD_READS_ENABLED = "true"
$env:PYTHON_WORKSPACE_READS_ENABLED = "true"
# Enable mutations only against disposable local data when needed:
# $env:PYTHON_CORE_WRITES_ENABLED = "true"
# $env:PYTHON_WORKSPACE_MUTATIONS_ENABLED = "true"
.\.venv\Scripts\python.exe -m uvicorn main:app --host 127.0.0.1 --port 8000 --no-access-log
```

In the second terminal, using the same Python environment and local
Supabase URL and public key:

```powershell
cd apps/core-api
$env:PYTHON_WEB_ORIGIN = "http://127.0.0.1:8010"
$env:PYTHON_WEB_CORE_URL = "http://127.0.0.1:8000"
$env:SUPABASE_URL = "http://127.0.0.1:55433"
$env:SUPABASE_PUBLIC_KEY = "<local public key>"
.\.venv\Scripts\python.exe -m uvicorn python_web:app --host 127.0.0.1 --port 8010 --no-access-log --no-proxy-headers
```

Open http://127.0.0.1:8010. No Node process is necessary for these routes.
Use the existing core write switches only when deliberately testing
profile or workspace mutations against disposable local data. The
public web app does not bypass core feature flags.

## Routes implemented

- Landing page, logo, stylesheet, liveness.
- Sign-in, sign-up, PKCE confirmation callback, recovery request,
  recovery-only password update, and sign-out.
- Protected dashboard, profile read/update, workspace list/create/detail.
- Active workspace selection scoped to the current session and revalidated
  against current membership on every dashboard load.
- Workspace and organization settings read/update; owner/admin team list,
  permitted member role changes and explicitly confirmed removal. The core
  and RLS remain the final authority. No automatic retries for mutations.
- Python-rendered Chat/Compare, Agent Studio, Knowledge and memory, Model Hub,
  Gemini credential settings, workspace activity and usage; all call explicit
  private core contracts with the caller's access token.
- Synthetic Chat/Compare/Agent/Knowledge execution remains CI-only, gated
  by the same disposable runner and loopback conditions as the private core.
- Live Gemini inference remains disabled; the BYOK settings only manage
  credential status and revision-bound save/disconnect. The legacy read-only
  catalog is available only with its explicit switches and BYOK disabled.
- Account settings, appearance preference, profile JSON preferences, help,
  and caller-owned avatar upload/read/remove with existing storage lifecycle RPCs.
- Optional local invitation management: create, list, rotate, revoke, accept
  and decline. Set `PYTHON_WEB_INVITATIONS_ENABLED=true` only with disposable
  data. Manual invitation links are returned once; no email delivery occurs.
- Caller-bound access tokens to the existing private Python core.
- Opaque, process-local browser session cookies, verified identity on each
  protected access, serialized refresh, bounded form bodies and responses,
  same-origin CSRF checks, escaped HTML and no private core route exposure.

## Separate container

From apps/core-api:

```sh
docker build -f Dockerfile.public-web -t thinkframe-web-preview .
docker run --rm -p 127.0.0.1:8010:8010 thinkframe-web-preview
```

This command runs the landing and public pages only; protected operations
require the configured local Auth and core services. Container loopback
does not refer to the Windows host. Native Python is the supported
integrated local preview; a container networking and durable session
design is still required before deployment. Never publish this image to
a public interface.

## Validation and limitations

The preceding checkpoint `ecb293d5479cceafec94b5eef3393762801fdac9`
passed all five PR workflows on 2026-12-08:
[Python](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47991521216),
[Application](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47991521225),
[Database](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47991521237),
[Go](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47991521288),
and [runner](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47991521210).

The current workspace extension passed 12 isolated HTTP tests under
Python 3.13.5, FastAPI 0.128.2, HTTPX 0.28.1 and pytest 9.0.2, including
foreign-workspace rejection, session-local selection, settings payload
validation, and member mutation safeguards. The disposable integration
script now checks selection plus settings/team reads. Fresh pinned CI
and real browser visual parity remain unverified for the new checkpoint.
No hosted account, email, or database was accessed.

Session storage is bounded in-process memory; restart signs users out.
This preview intentionally accepts only explicit loopback HTTP origins.
Cookies are HttpOnly and SameSite=Lax, but the preview is not an HTTPS
production session design. PKCE requires the originating browser and
expires locally after 15 minutes. Email redirect allowlists and real
confirmation/recovery/resend behavior require separate acceptance.

Remaining: real invitation email and hosted acceptance, avatar lifecycle
acceptance with real disposable storage, full team, settings and AI UI
parity, browser-native streaming/reconnection, full
organization activity/usage pagination, durable production sessions,
tooling replacement and TypeScript removal. The legacy web
remains available and is not removed or silently used by the preview.

## AI UI migration checkpoint

The preceding workspace checkpoint `dd82376ea3e0a65ad0d69d721c48eae421689473` passed all five
[PR Python](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47993937608),
[Application](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47993937567),
[Database](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47993937748),
[Go](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47993937666) and
[runner](https://github.com/Athithiyan-org-s/AI-Agent/actions/runs/47993937705) workflows.

The new Python web AI route module passed 19 isolated HTTP test functions
(including the existing 12). The code and tests were compiled locally under
Python 3.13.5 with FastAPI 0.128.2, HTTPX 0.28.1, and pytest 9.0.2; source
blob hashes match the local files. Fresh pinned CI and real disposable
integration still need verification. The Python UI supports explicit
refresh of durable run results, not automatic browser streaming yet.
No hosted data or provider call was made. No TypeScript sources removed.

## Account checkpoint

25 isolated HTTP test functions passed locally, including profile preferences,
theme controls, scoped invitation creation and rotation, token acceptance,
revocation, and avatar lifecycle, uncertain outcomes and conflict handling.
The tests use synthetic transports, not hosted data. This remains a loopback
candidate; live email, storage acceptance and durable sessions are outstanding.
