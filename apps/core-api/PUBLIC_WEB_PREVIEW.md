# Python web migration preview

Status: **Implemented candidate, not full parity or production acceptance.**

The independent Python web entrypoint uses the existing pinned Python
requirements. It does not mount the private core API and does not forward
requests to legacy Next.js. The older landing-only preview is retained
for rollback.

## Windows PowerShell local development

Run from the repository root, with disposable local Supabase already
running and its public/anon key available. Never use a service-role key.

In the first terminal:

```powershell
cd apps/core-api
$env:SUPABASE_URL = "http://127.0.0.1:55433"
$env:SUPABASE_PUBLIC_KEY = "<local public key>"
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --no-access-log
```

In the second terminal, using the same Python environment and local
Supabase URL and public key:

```powershell
cd apps/core-api
$env:PYTHON_WEB_ORIGIN = "http://127.0.0.1:8010"
$env:PYTHON_WEB_CORE_URL = "http://127.0.0.1:8000"
$env:SUPABASE_URL = "http://127.0.0.1:55433"
$env:SUPABASE_PUBLIC_KEY = "<local public key>"
python -m uvicorn python_web:app --host 127.0.0.1 --port 8010 --no-access-log --no-proxy-headers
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

Nine local isolated HTTP test functions passed (three existing landing
checks and six new auth/core checks) under Python 3.13.5, FastAPI 0.128.2,
HTTPX 0.28.1 and pytest 9.0.2. A live local Uvicorn smoke confirmed eight
public/protected/isolation routes. Exact source blob hashes were checked
before publishing. The pinned CI environment, actual disposable Auth/core
acceptance, container build and browser visual parity remain separate
gates. No hosted account, email, or database was accessed.

Session storage is bounded in-process memory; restart signs users out.
This preview intentionally accepts only explicit loopback HTTP origins.
Cookies are HttpOnly and SameSite=Lax, but the preview is not an HTTPS
production session design. PKCE requires the originating browser and
expires locally after 15 minutes. Email redirect allowlists and real
confirmation/recovery/resend behavior require separate acceptance.

Remaining: invitation flows, avatar/storage, team/settings/preferences,
workspace switching, complete AI and Model Hub/Chat/Compare/Agent/Knowledge
frontends, streaming, browser accessibility parity, durable production
sessions, tooling replacement and TypeScript removal. The legacy web
remains available and is not removed or silently used by the preview.
