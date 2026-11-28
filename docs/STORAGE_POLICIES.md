# Private workspace Storage

Bucket `workspace-files` is private, limited to 25 MiB, and permits an initial allowlist of PDF, text, CSV, JSON, PNG, JPEG, and WebP content types. Public URLs are not enabled.

Object paths must follow:
`workspace_id/user_id/filename`

Policies require active workspace membership. Uploads are restricted to the authenticated user's path and workspace roles owner/admin/manager/member (viewer is read-only). Reads require membership, including viewers. Update/delete are allowed to the uploader or workspace owner/admin.

Use short-lived signed URLs through an authorized server operation. This initial SQL policy is a tenant-access foundation, not a complete upload pipeline: content sniffing, malware scanning, retention, lifecycle cleanup, per-workspace quotas and signed URL endpoints remain future work. Storage API upload size/MIME metadata must not be trusted without server-side validation.
