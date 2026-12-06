# Private workspace Storage

Bucket `workspace-files` is private, limited to 25 MiB, and permits an initial allowlist of PDF, text, CSV, JSON, PNG, JPEG, and WebP content types. Public URLs are not enabled.

Object paths must follow:
`workspace_id/user_id/filename`

Policies require active workspace membership. Uploads are restricted to the authenticated user's path and workspace roles owner/admin/manager/member (viewer is read-only). Reads require membership, including viewers. Update/delete are allowed to the uploader or workspace owner/admin.

Use short-lived signed URLs through an authorized server operation. This initial SQL policy is a tenant-access foundation, not a complete upload pipeline: content sniffing, malware scanning, retention, lifecycle cleanup, per-workspace quotas and signed URL endpoints remain future work. Storage API upload size/MIME metadata must not be trusted without server-side validation.

## Profile avatar lifecycle

Issue #36: avatar updates use immutable, user-scoped object names and an atomic
compare-and-set of the profile pointer. Concurrent uploads or removals return
409 when the expected pointer has changed. Deletion detaches the pointer before
object removal. A transport or ambiguous database error retains both candidate
objects instead of risking deletion of a currently referenced avatar.

Only an app-generated path within the authenticated user's folder is eligible
for cleanup. Detached objects receive at most two immediate removal attempts;
a failed cleanup is reported without object names or credentials. The profile
page distinguishes successful pointer changes from unconfirmed storage cleanup.
This is a consistency improvement, not a durable orphan-recovery queue.
Recovery of orphan objects after process interruption or ambiguous updates is
still outstanding and must use an explicitly reviewed, tenant-scoped process
that cannot delete referenced or in-flight uploads. Do not perform hosted
object deletion as part of CI. Keep issue #36 open until the remaining recovery
and concurrent runtime acceptance criteria are met.
