import { z } from 'zod';
const id=z.string().uuid();
const digest=z.string().regex(/^[0-9a-f]{64}$/);
const scope={workspace_id:id};
const target={...scope,id};
export const approvalCommand=z.discriminatedUnion('operation',[
  z.object({...scope,operation:z.literal('list')}).strict(),
  z.object({...target,operation:z.literal('request'),document_id:id}).strict(),
  z.object({...target,operation:z.literal('approve'),content_digest:digest}).strict(),
  z.object({...target,operation:z.literal('reject'),content_digest:digest}).strict(),
  z.object({...target,operation:z.literal('revoke'),content_digest:digest}).strict(),
  z.object({...target,operation:z.literal('execute'),content_digest:digest}).strict(),
]);
export const approval=z.object({
  ...target,requester_id:id,document_id:id,title:z.string().max(160),action:z.literal('share_document'),
  revision:digest,content_digest:digest,state:z.enum(['pending','approved','rejected','revoked','executed','expired']),
  reviewer_id:id.nullable(),created_at:z.string(),expires_at:z.string(),decided_at:z.string().nullable(),executed_at:z.string().nullable(),
}).strict();
export const approvalHistory=z.array(approval).max(50);
export type ApprovalCommand=z.infer<typeof approvalCommand>;
export type Approval=z.infer<typeof approval>;
