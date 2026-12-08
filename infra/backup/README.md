# Backup and recovery boundary

Use the encrypted logical-backup script only against a separately approved PostgreSQL service and with a least-privilege backup identity. Keep the age decryption key separate from the encrypted backup. The script does not create or change a database; it streams the logical dump directly into encryption. Record environment, schema version, image digest and encrypted artifact hash. Supabase managed backups, Auth, Storage object bytes, Vault encryption material and project-level settings require their own owner-approved recovery procedures; a logical database dump is not a complete managed-platform backup.

For restoration, choose a disposable isolated environment, provision the matching extensions/auth roles and use the approved encrypted artifact and verified operator identity. Never restore onto production or run a destructive clean/overwrite without explicit approval. Review tenant isolation, storage references, credential rotation, job reconciliation, and retention before activation. Roll back application services by selecting the previous immutable image set; never automatically reverse a destructive schema migration. No backup or restore has been executed.

## Local disposable restore command

`restore-disposable-pg-backup.sh` is an explicit, Linux-only logical recovery
helper. It accepts only 127.0.0.1, a named `thinkframe_restore_...` database,
the exact confirmation string, a separately recorded encrypted SHA-256,
an operator-owned age identity, a private temporary directory and a private
libpq password file. It refuses nonempty or shared target databases and
restores in one transaction without create, clean, ownership or ACL changes.
It does not create a database or execute against the original service.
Provision a separate exclusive local PostgreSQL cluster/database with the
required roles and extension binaries, and prevent all other clients during
the rehearsal. A loopback port can still be a tunnel: the operator must
confirm that it reaches the disposable instance, not a production server.
The decrypted temporary dump is removed on normal shell exit, but a hard
kill, filesystem snapshots or disk recovery may retain bytes; use encrypted
private storage and manage its lifecycle. Source only; no backup, restore,
database mutation or recovery verification has been performed.

The original grants, role ownership, Supabase Auth/Storage/Vault services
and hosted control plane are not recovered by this helper. They require
separate authorized recovery procedures and acceptance.
