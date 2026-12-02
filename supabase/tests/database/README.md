# Database tests

SQL pgTAP tests live under `supabase/tests/database` and are executed by `supabase test db`.
Fixtures are synthetic and each test file runs in its own transaction and rolls back.
