# Role Permissions

Authorization is enforced by PostgreSQL RLS and trigger guards; UI controls are not a security boundary.

| Action | Owner | Admin | Manager | Member | Viewer |
|---|---|---|---|---|---|
| View workspace | Yes | Yes | Yes | Yes | Yes |
| Edit workspace/organization settings | Yes | Yes | No | No | No |
| Invite members | All allowed roles | Manager/member/viewer | Member/viewer | No | No |
| Manage member roles | Yes | Restricted: cannot manage admins/owners or grant admin | No | No | No |
| Remove members | Yes | Restricted: cannot remove admins/owners | No | No | No |
| Manage invitations | Role-policy-limited | Role-policy-limited | Member/viewer invitations | No | No |
| Delete workspace | Not implemented | No | No | No | No |
| Transfer ownership | Not implemented | No | No | No | No |

Admins cannot remove/replace the owner. Members cannot change their own role. Managers cannot promote themselves. Owner membership is protected by database guards. Invitation roles cannot include owner. Viewer storage upload is denied. Workspace settings and organization creation RPCs use SECURITY INVOKER and membership-based authorization.