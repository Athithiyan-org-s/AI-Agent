# Workspace Management

## Personal workspace

Hosted migration `20261128000400_auth_workspace_provisioning_audit.sql` provisions profile, personal workspace and owner membership atomically from the `auth.users` insert trigger. A unique partial index prevents duplicate personal workspaces.

## Organization workspace

`create_organization_workspace` RPC creates the organization, organization workspace and creator owner membership in one transaction. Organization slug uniqueness and validation are database-enforced. The server uses the authenticated Supabase client; creator identity is derived from `auth.uid()`.

## Switching

Workspace list API returns only active memberships. The switch endpoint validates membership before setting the HttpOnly `active-workspace` cookie. Workspace switcher UI reloads the application after selection so scoped state is not carried over. The cookie is selection state only; every server operation and RLS policy reauthorizes.

## Settings

Workspace settings are updated transactionally by `update_workspace_settings` RPC, which uses SECURITY INVOKER and RLS. Owners/admins may update workspace name; organization workspaces also allow authorized organization name and slug edits. Database audit triggers record changed field indicators, not secret values.

## Member administration

Team routes allow owner/admin member management; policies and trigger guards prevent self-role changes, owner modification and admin privilege escalation. Managers may invite roles allowed by the database invitation policy.

## APIs

- GET/POST `/api/workspaces`
- GET/PATCH `/api/workspaces/[workspaceId]`
- GET/POST `/api/workspaces/active`
- GET/PATCH/DELETE `/api/workspaces/[workspaceId]/members`
- GET/POST `/api/workspaces/[workspaceId]/invitations`
- PATCH `/api/workspaces/[workspaceId]/invitations/[invitationId]`
- POST `/api/workspaces/[workspaceId]/invitations/[invitationId]/resend`

Ownership transfer and workspace deletion are intentionally not implemented yet.
