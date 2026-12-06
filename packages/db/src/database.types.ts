export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      ai_catalog_snapshots: {
        Row: {
          discovered_at: string;
          id: string;
          provider_id: string;
          stored_at: string;
        };
        ComputedFields: never;
        Insert: {
          discovered_at: string;
          id?: string;
          provider_id: string;
          stored_at?: string;
        };
        Update: {
          discovered_at?: string;
          id?: string;
          provider_id?: string;
          stored_at?: string;
        };
        Relationships: [];
      };
      ai_free_accounts: {
        Row: {
          auto_topup_disabled: boolean;
          credential_expires_at: string | null;
          credential_id: string | null;
          credential_verified_at: string | null;
          enabled: boolean;
          expires_at: string | null;
          free_only_confirmed: boolean;
          id: string;
          no_payment_required: boolean;
          paid_overage_disabled: boolean;
          provider_id: string;
          quota_end: string | null;
          quota_limit: number | null;
          quota_start: string | null;
          quota_used: number;
          verified_at: string | null;
        };
        ComputedFields: never;
        Insert: {
          auto_topup_disabled?: boolean;
          credential_expires_at?: string | null;
          credential_id?: string | null;
          credential_verified_at?: string | null;
          enabled?: boolean;
          expires_at?: string | null;
          free_only_confirmed?: boolean;
          id?: string;
          no_payment_required?: boolean;
          paid_overage_disabled?: boolean;
          provider_id: string;
          quota_end?: string | null;
          quota_limit?: number | null;
          quota_start?: string | null;
          quota_used?: number;
          verified_at?: string | null;
        };
        Update: {
          auto_topup_disabled?: boolean;
          credential_expires_at?: string | null;
          credential_id?: string | null;
          credential_verified_at?: string | null;
          enabled?: boolean;
          expires_at?: string | null;
          free_only_confirmed?: boolean;
          id?: string;
          no_payment_required?: boolean;
          paid_overage_disabled?: boolean;
          provider_id?: string;
          quota_end?: string | null;
          quota_limit?: number | null;
          quota_start?: string | null;
          quota_used?: number;
          verified_at?: string | null;
        };
        Relationships: [];
      };
      ai_free_quota_reservations: {
        Row: {
          account_id: string;
          claimed_until: string | null;
          cost_status: string;
          credential_id: string | null;
          evidence_id: string;
          execution_state: string;
          input_tokens: number | null;
          lifecycle_updated_at: string | null;
          model_id: string;
          output_tokens: number | null;
          reconciliation_id: string | null;
          request_id: string;
          reserved_at: string;
          reserved_until: string | null;
          snapshot_id: string;
          total_tokens: number | null;
          user_id: string;
          window_end: string;
          window_start: string;
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          account_id: string;
          claimed_until?: string | null;
          cost_status?: string;
          credential_id?: string | null;
          evidence_id: string;
          execution_state?: string;
          input_tokens?: number | null;
          lifecycle_updated_at?: string | null;
          model_id: string;
          output_tokens?: number | null;
          reconciliation_id?: string | null;
          request_id: string;
          reserved_at?: string;
          reserved_until?: string | null;
          snapshot_id: string;
          total_tokens?: number | null;
          user_id: string;
          window_end: string;
          window_start: string;
          workspace_id: string;
        };
        Update: {
          account_id?: string;
          claimed_until?: string | null;
          cost_status?: string;
          credential_id?: string | null;
          evidence_id?: string;
          execution_state?: string;
          input_tokens?: number | null;
          lifecycle_updated_at?: string | null;
          model_id?: string;
          output_tokens?: number | null;
          reconciliation_id?: string | null;
          request_id?: string;
          reserved_at?: string;
          reserved_until?: string | null;
          snapshot_id?: string;
          total_tokens?: number | null;
          user_id?: string;
          window_end?: string;
          window_start?: string;
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'ai_free_quota_reservations_account_id_fkey';
            columns: ['account_id'];
            isOneToOne: false;
            referencedRelation: 'ai_free_accounts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'ai_free_quota_reservations_evidence_id_fkey';
            columns: ['evidence_id'];
            isOneToOne: false;
            referencedRelation: 'ai_model_free_evidence';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'ai_free_quota_reservations_snapshot_id_fkey';
            columns: ['snapshot_id'];
            isOneToOne: false;
            referencedRelation: 'ai_catalog_snapshots';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'ai_free_quota_reservations_snapshot_id_model_id_fkey';
            columns: ['snapshot_id', 'model_id'];
            isOneToOne: false;
            referencedRelation: 'ai_model_registry';
            referencedColumns: ['snapshot_id', 'model_id'];
          },
          {
            foreignKeyName: 'ai_free_quota_reservations_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
        ];
      };
      ai_model_free_evidence: {
        Row: {
          access_class: string;
          account_id: string;
          callable_verified: boolean;
          data_policy_approved: boolean;
          enabled: boolean;
          endpoint: string;
          evidence_url: string;
          expires_at: string;
          id: string;
          model_id: string;
          pricing_zero: boolean;
          terms_approved: boolean;
          verified_at: string;
        };
        ComputedFields: never;
        Insert: {
          access_class: string;
          account_id: string;
          callable_verified?: boolean;
          data_policy_approved?: boolean;
          enabled?: boolean;
          endpoint: string;
          evidence_url: string;
          expires_at: string;
          id?: string;
          model_id: string;
          pricing_zero?: boolean;
          terms_approved?: boolean;
          verified_at: string;
        };
        Update: {
          access_class?: string;
          account_id?: string;
          callable_verified?: boolean;
          data_policy_approved?: boolean;
          enabled?: boolean;
          endpoint?: string;
          evidence_url?: string;
          expires_at?: string;
          id?: string;
          model_id?: string;
          pricing_zero?: boolean;
          terms_approved?: boolean;
          verified_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'ai_model_free_evidence_account_id_fkey';
            columns: ['account_id'];
            isOneToOne: false;
            referencedRelation: 'ai_free_accounts';
            referencedColumns: ['id'];
          },
        ];
      };
      ai_model_registry: {
        Row: {
          catalog_access_class: string;
          context_window: number | null;
          display_name: string;
          evidence_url: string;
          input_modalities: string[];
          model_id: string;
          output_modalities: string[];
          snapshot_id: string;
          zero_price_candidate: boolean;
        };
        ComputedFields: never;
        Insert: {
          catalog_access_class: string;
          context_window?: number | null;
          display_name: string;
          evidence_url: string;
          input_modalities: string[];
          model_id: string;
          output_modalities: string[];
          snapshot_id: string;
          zero_price_candidate: boolean;
        };
        Update: {
          catalog_access_class?: string;
          context_window?: number | null;
          display_name?: string;
          evidence_url?: string;
          input_modalities?: string[];
          model_id?: string;
          output_modalities?: string[];
          snapshot_id?: string;
          zero_price_candidate?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'ai_model_registry_snapshot_id_fkey';
            columns: ['snapshot_id'];
            isOneToOne: false;
            referencedRelation: 'ai_catalog_snapshots';
            referencedColumns: ['id'];
          },
        ];
      };
      audit_events: {
        Row: {
          actor_user_id: string | null;
          created_at: string;
          event_type: string;
          id: string;
          metadata: NonNullable<Json>;
          workspace_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          actor_user_id?: string | null;
          created_at?: string;
          event_type: string;
          id?: string;
          metadata?: NonNullable<Json>;
          workspace_id?: string | null;
        };
        Update: {
          actor_user_id?: string | null;
          created_at?: string;
          event_type?: string;
          id?: string;
          metadata?: NonNullable<Json>;
          workspace_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'audit_events_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
        ];
      };
      invitations: {
        Row: {
          accepted_at: string | null;
          created_at: string;
          expires_at: string;
          id: string;
          invited_by: string;
          invited_email: string;
          last_resent_at: string | null;
          role: string;
          status: string;
          token_hash: string;
          updated_at: string;
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          accepted_at?: string | null;
          created_at?: string;
          expires_at: string;
          id?: string;
          invited_by: string;
          invited_email: string;
          last_resent_at?: string | null;
          role: string;
          status?: string;
          token_hash: string;
          updated_at?: string;
          workspace_id: string;
        };
        Update: {
          accepted_at?: string | null;
          created_at?: string;
          expires_at?: string;
          id?: string;
          invited_by?: string;
          invited_email?: string;
          last_resent_at?: string | null;
          role?: string;
          status?: string;
          token_hash?: string;
          updated_at?: string;
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'invitations_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
        ];
      };
      organizations: {
        Row: {
          created_at: string;
          created_by: string;
          id: string;
          name: string;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by: string;
          id?: string;
          name: string;
          slug: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          id?: string;
          name?: string;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_path: string | null;
          created_at: string;
          display_name: string | null;
          preferences: NonNullable<Json>;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_path?: string | null;
          created_at?: string;
          display_name?: string | null;
          preferences?: NonNullable<Json>;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          avatar_path?: string | null;
          created_at?: string;
          display_name?: string | null;
          preferences?: NonNullable<Json>;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      workspace_members: {
        Row: {
          created_at: string;
          id: string;
          joined_at: string | null;
          role: string;
          status: string;
          updated_at: string;
          user_id: string;
          workspace_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          joined_at?: string | null;
          role: string;
          status?: string;
          updated_at?: string;
          user_id: string;
          workspace_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          joined_at?: string | null;
          role?: string;
          status?: string;
          updated_at?: string;
          user_id?: string;
          workspace_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'workspace_members_workspace_id_fkey';
            columns: ['workspace_id'];
            isOneToOne: false;
            referencedRelation: 'workspaces';
            referencedColumns: ['id'];
          },
        ];
      };
      workspaces: {
        Row: {
          created_at: string;
          created_by: string;
          id: string;
          kind: string;
          name: string;
          organization_id: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by: string;
          id?: string;
          kind: string;
          name: string;
          organization_id?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          id?: string;
          kind?: string;
          name?: string;
          organization_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'workspaces_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      accept_workspace_invitation: {
        Args: { invitation_token: string };
        Returns: string;
      };
      claim_profile_avatar_cleanup: {
        Args: Record<PropertyKey, never>;
        Returns: string[];
      };
      create_organization_workspace: {
        Args: {
          p_organization_name: string;
          p_slug: string;
          p_workspace_name: string;
        };
        Returns: string;
      };
      finish_own_profile_avatar_cleanup: {
        Args: { p_path: string };
        Returns: boolean;
      };
      finish_profile_avatar_cleanup_job: {
        Args: { p_path: string };
        Returns: boolean;
      };
      forget_knowledge_document: {
        Args: { p_document: string; p_workspace: string };
        Returns: boolean;
      };
      forget_preference: {
        Args: { p_memory: string; p_workspace: string };
        Returns: boolean;
      };
      list_knowledge_documents: {
        Args: { p_workspace: string };
        Returns: {
          created_at: string;
          expires_at: string;
          id: string;
          revision: string;
          title: string;
          visibility: string;
        }[];
      };
      list_knowledge_memories: {
        Args: { p_workspace: string };
        Returns: {
          author_id: string;
          content: string;
          created_at: string;
          expires_at: string;
          id: string;
          visibility: string;
        }[];
      };
      match_knowledge_chunks: {
        Args: {
          p_embedding: number[];
          p_limit: number;
          p_version: string;
          p_workspace: string;
        };
        Returns: {
          content: string;
          distance: number;
          document_id: string;
          ordinal: number;
          revision: string;
          start_character: number;
        }[];
      };
      read_ai_catalog_snapshot: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      register_knowledge_document: {
        Args: {
          p_chunks: string[];
          p_media_type: string;
          p_title: string;
          p_visibility: string;
          p_workspace: string;
        };
        Returns: string;
      };
      reject_workspace_invitation: {
        Args: { invitation_token: string };
        Returns: string;
      };
      remember_preference: {
        Args: {
          p_content: string;
          p_retention_days: number;
          p_visibility: string;
          p_workspace: string;
        };
        Returns: string;
      };
      resend_workspace_invitation: {
        Args: {
          p_expires_at: string;
          p_invitation_id: string;
          p_token_hash: string;
        };
        Returns: boolean;
      };
      reserve_ai_free_execution: {
        Args: {
          p_account_id: string;
          p_credential_id: string;
          p_model_id: string;
          p_request_id: string;
          p_user_id: string;
          p_workspace_id: string;
        };
        Returns: string;
      };
      reserve_ai_free_request: {
        Args: {
          p_account_id: string;
          p_model_id: string;
          p_request_id: string;
          p_user_id: string;
          p_workspace_id: string;
        };
        Returns: string;
      };
      reserve_profile_avatar: { Args: { p_path: string }; Returns: boolean };
      retire_profile_avatar: { Args: { p_path: string }; Returns: boolean };
      search_knowledge_documents: {
        Args: { p_limit: number; p_query: string; p_workspace: string };
        Returns: {
          content: string;
          document_id: string;
          ordinal: number;
          revision: string;
          start_character: number;
        }[];
      };
      store_ai_catalog_snapshot: { Args: { p_catalog: Json }; Returns: string };
      transition_ai_free_execution: {
        Args: {
          p_account_id: string;
          p_action: string;
          p_cost_status?: string;
          p_credential_id: string;
          p_input_tokens?: number;
          p_model_id: string;
          p_output_tokens?: number;
          p_reconciliation_id?: string;
          p_request_id: string;
          p_total_tokens?: number;
          p_user_id: string;
          p_workspace_id: string;
        };
        Returns: string;
      };
      update_workspace_settings: {
        Args: {
          p_organization_name?: string;
          p_organization_slug?: string;
          p_workspace_id: string;
          p_workspace_name: string;
        };
        Returns: string;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  'public'
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] &
        DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] &
        DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema['Tables']
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema['Enums']
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema['CompositeTypes']
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
