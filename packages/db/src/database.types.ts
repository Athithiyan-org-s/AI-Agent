/* Generated database type boundary. Refresh with: pnpm db:types
 * CI regenerates this file from the local migration schema and uploads the canonical
 * CLI output. This is the initial typed schema surface for application integration.
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];
type Table<Row, Insert, Update = Partial<Insert>> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: [];
};
type TimestampFields = { created_at: string; updated_at: string };
type MembershipRole = "owner" | "admin" | "manager" | "member" | "viewer";
type MembershipStatus = "active" | "pending" | "suspended" | "revoked";
type InvitationStatus = "pending" | "accepted" | "expired" | "revoked";
export type Database = {
  public: {
    Tables: {
      profiles: Table<{ user_id: string; display_name: string | null; avatar_path: string | null; preferences: Json; created_at: string; updated_at: string }, { user_id: string; display_name?: string | null; avatar_path?: string | null; preferences?: Json; created_at?: string; updated_at?: string }, { display_name?: string | null; avatar_path?: string | null; preferences?: Json; updated_at?: string }>;
      organizations: Table<{ id: string; name: string; slug: string; created_by: string } & TimestampFields, { id?: string; name: string; slug: string; created_by: string; created_at?: string; updated_at?: string }, { name?: string; slug?: string; updated_at?: string }>;
      workspaces: Table<{ id: string; organization_id: string | null; name: string; kind: "personal" | "organization"; created_by: string } & TimestampFields, { id?: string; organization_id?: string | null; name: string; kind: "personal" | "organization"; created_by: string; created_at?: string; updated_at?: string }, { organization_id?: string | null; name?: string; kind?: "personal" | "organization"; updated_at?: string }>;
      workspace_members: Table<{ id: string; workspace_id: string; user_id: string; role: MembershipRole; status: MembershipStatus; joined_at: string | null } & TimestampFields, { id?: string; workspace_id: string; user_id: string; role: MembershipRole; status?: MembershipStatus; joined_at?: string | null; created_at?: string; updated_at?: string }, { role?: MembershipRole; status?: MembershipStatus; joined_at?: string | null; updated_at?: string }>;
      invitations: Table<{ id: string; workspace_id: string; invited_email: string; role: Exclude<MembershipRole, "owner">; token_hash: string; expires_at: string; status: InvitationStatus; invited_by: string; accepted_at: string | null } & TimestampFields, { id?: string; workspace_id: string; invited_email: string; role: Exclude<MembershipRole, "owner">; token_hash: string; expires_at: string; status?: InvitationStatus; invited_by: string; accepted_at?: string | null; created_at?: string; updated_at?: string }, { status?: InvitationStatus; accepted_at?: string | null; updated_at?: string }>;
    };
    Views: Record<string, never>;
    Functions: { accept_workspace_invitation: { Args: { invitation_token: string }; Returns: string } };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
export type Tables<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];
