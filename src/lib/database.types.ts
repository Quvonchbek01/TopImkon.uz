export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      admin_roles: {
        Row: {
          created_at: string;
          role: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          role: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          role?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      audit_log: {
        Row: {
          action: string;
          actor: string | null;
          created_at: string;
          diff: Json | null;
          entity: string;
          entity_id: string | null;
          id: number;
        };
        ComputedFields: never;
        Insert: {
          action: string;
          actor?: string | null;
          created_at?: string;
          diff?: Json | null;
          entity: string;
          entity_id?: string | null;
          id?: number;
        };
        Update: {
          action?: string;
          actor?: string | null;
          created_at?: string;
          diff?: Json | null;
          entity?: string;
          entity_id?: string | null;
          id?: number;
        };
        Relationships: [];
      };
      opportunities: {
        Row: {
          age_max: number | null;
          age_min: number | null;
          application_url: string;
          city: string | null;
          country: string | null;
          created_at: string;
          created_by: string | null;
          currency: string | null;
          deadline_date: string | null;
          deadline_type: string;
          duration_months: number | null;
          education_levels: string[];
          fields_of_study: string[];
          funding_details: string | null;
          funding_type: string;
          gpa_scale: number | null;
          id: string;
          is_demo: boolean;
          is_featured: boolean;
          is_hybrid: boolean;
          is_remote: boolean;
          is_verified: boolean;
          language_requirements: NonNullable<Json>;
          last_verified_at: string | null;
          min_gpa: number | null;
          nationality_countries: string[];
          nationality_rule: string;
          organization_id: string;
          region: string | null;
          required_documents: string[];
          saves_count: number;
          search_text: string | null;
          search_vector: unknown;
          slug: string;
          source_url: string;
          start_date: string | null;
          status: string;
          stipend_amount: number | null;
          type: string;
          typical_month: number | null;
          updated_at: string;
          uzbekistan_eligible: boolean;
          views_count: number;
        };
        ComputedFields: never;
        Insert: {
          age_max?: number | null;
          age_min?: number | null;
          application_url: string;
          city?: string | null;
          country?: string | null;
          created_at?: string;
          created_by?: string | null;
          currency?: string | null;
          deadline_date?: string | null;
          deadline_type?: string;
          duration_months?: number | null;
          education_levels?: string[];
          fields_of_study?: string[];
          funding_details?: string | null;
          funding_type?: string;
          gpa_scale?: number | null;
          id?: string;
          is_demo?: boolean;
          is_featured?: boolean;
          is_hybrid?: boolean;
          is_remote?: boolean;
          is_verified?: boolean;
          language_requirements?: NonNullable<Json>;
          last_verified_at?: string | null;
          min_gpa?: number | null;
          nationality_countries?: string[];
          nationality_rule?: string;
          organization_id: string;
          region?: string | null;
          required_documents?: string[];
          saves_count?: number;
          search_text?: string | null;
          search_vector?: unknown;
          slug: string;
          source_url: string;
          start_date?: string | null;
          status?: string;
          stipend_amount?: number | null;
          type: string;
          typical_month?: number | null;
          updated_at?: string;
          uzbekistan_eligible?: boolean;
          views_count?: number;
        };
        Update: {
          age_max?: number | null;
          age_min?: number | null;
          application_url?: string;
          city?: string | null;
          country?: string | null;
          created_at?: string;
          created_by?: string | null;
          currency?: string | null;
          deadline_date?: string | null;
          deadline_type?: string;
          duration_months?: number | null;
          education_levels?: string[];
          fields_of_study?: string[];
          funding_details?: string | null;
          funding_type?: string;
          gpa_scale?: number | null;
          id?: string;
          is_demo?: boolean;
          is_featured?: boolean;
          is_hybrid?: boolean;
          is_remote?: boolean;
          is_verified?: boolean;
          language_requirements?: NonNullable<Json>;
          last_verified_at?: string | null;
          min_gpa?: number | null;
          nationality_countries?: string[];
          nationality_rule?: string;
          organization_id?: string;
          region?: string | null;
          required_documents?: string[];
          saves_count?: number;
          search_text?: string | null;
          search_vector?: unknown;
          slug?: string;
          source_url?: string;
          start_date?: string | null;
          status?: string;
          stipend_amount?: number | null;
          type?: string;
          typical_month?: number | null;
          updated_at?: string;
          uzbekistan_eligible?: boolean;
          views_count?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'opportunities_organization_id_fkey';
            columns: ['organization_id'];
            isOneToOne: false;
            referencedRelation: 'organizations';
            referencedColumns: ['id'];
          },
        ];
      };
      opportunity_translations: {
        Row: {
          benefits: string | null;
          description_md: string | null;
          how_to_apply: string | null;
          locale: string;
          opportunity_id: string;
          short_summary: string | null;
          title: string;
        };
        ComputedFields: never;
        Insert: {
          benefits?: string | null;
          description_md?: string | null;
          how_to_apply?: string | null;
          locale: string;
          opportunity_id: string;
          short_summary?: string | null;
          title: string;
        };
        Update: {
          benefits?: string | null;
          description_md?: string | null;
          how_to_apply?: string | null;
          locale?: string;
          opportunity_id?: string;
          short_summary?: string | null;
          title?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'opportunity_translations_opportunity_id_fkey';
            columns: ['opportunity_id'];
            isOneToOne: false;
            referencedRelation: 'opportunities';
            referencedColumns: ['id'];
          },
        ];
      };
      organizations: {
        Row: {
          created_at: string;
          id: string;
          logo_url: string | null;
          name: string;
          updated_at: string;
          website: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          logo_url?: string | null;
          name: string;
          updated_at?: string;
          website?: string | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          logo_url?: string | null;
          name?: string;
          updated_at?: string;
          website?: string | null;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          citizenship: string;
          created_at: string;
          date_of_birth: string | null;
          education_level: string | null;
          fields_of_study: string[];
          full_name: string | null;
          funding_need: string;
          gpa: number | null;
          gpa_scale: number | null;
          graduation_year: number | null;
          interested_countries: string[];
          interested_regions: string[];
          interested_types: string[];
          language_certificates: NonNullable<Json>;
          onboarding_completed_at: string | null;
          preferred_locale: string;
          theme: string;
          university: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          citizenship?: string;
          created_at?: string;
          date_of_birth?: string | null;
          education_level?: string | null;
          fields_of_study?: string[];
          full_name?: string | null;
          funding_need?: string;
          gpa?: number | null;
          gpa_scale?: number | null;
          graduation_year?: number | null;
          interested_countries?: string[];
          interested_regions?: string[];
          interested_types?: string[];
          language_certificates?: NonNullable<Json>;
          onboarding_completed_at?: string | null;
          preferred_locale?: string;
          theme?: string;
          university?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          avatar_url?: string | null;
          citizenship?: string;
          created_at?: string;
          date_of_birth?: string | null;
          education_level?: string | null;
          fields_of_study?: string[];
          full_name?: string | null;
          funding_need?: string;
          gpa?: number | null;
          gpa_scale?: number | null;
          graduation_year?: number | null;
          interested_countries?: string[];
          interested_regions?: string[];
          interested_types?: string[];
          language_certificates?: NonNullable<Json>;
          onboarding_completed_at?: string | null;
          preferred_locale?: string;
          theme?: string;
          university?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      reports: {
        Row: {
          created_at: string;
          details: string | null;
          id: string;
          opportunity_id: string;
          reason: string;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          details?: string | null;
          id?: string;
          opportunity_id: string;
          reason: string;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          details?: string | null;
          id?: string;
          opportunity_id?: string;
          reason?: string;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'reports_opportunity_id_fkey';
            columns: ['opportunity_id'];
            isOneToOne: false;
            referencedRelation: 'opportunities';
            referencedColumns: ['id'];
          },
        ];
      };
      saved_opportunities: {
        Row: {
          created_at: string;
          opportunity_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          opportunity_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          opportunity_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'saved_opportunities_opportunity_id_fkey';
            columns: ['opportunity_id'];
            isOneToOne: false;
            referencedRelation: 'opportunities';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'saved_opportunities_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'users';
            referencedColumns: ['id'];
          },
        ];
      };
      suggestions: {
        Row: {
          created_at: string;
          id: string;
          note: string | null;
          status: string;
          updated_at: string;
          url: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          note?: string | null;
          status?: string;
          updated_at?: string;
          url: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          note?: string | null;
          status?: string;
          updated_at?: string;
          url?: string;
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      country_search_names: { Args: { code: string }; Returns: string };
      current_profile_for_search: {
        Args: Record<PropertyKey, never>;
        Returns: { education_level: string; citizenship: string }[];
      };
      field_search_names: { Args: { fields: string[] }; Returns: string };
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean };
      is_iso_country_list: { Args: { p_countries: string[] }; Returns: boolean };
      is_staff: { Args: Record<PropertyKey, never>; Returns: boolean };
      jsonb_text_array: { Args: { p: Json; key: string }; Returns: string[] };
      normalize_uz: { Args: { value: string }; Returns: string };
      record_opportunity_view: { Args: { p_id: string }; Returns: undefined };
      rls_enabled_tables: {
        Args: Record<PropertyKey, never>;
        Returns: { table_name: string; enabled: boolean }[];
      };
      staff_role: { Args: Record<PropertyKey, never>; Returns: string };
      search_key: { Args: { value: string }; Returns: string };
      search_matches: {
        Args: { params: Json; skip?: string | null };
        Returns: Database['public']['Tables']['opportunities']['Row'][];
      };
      search_opportunities: { Args: { params: Json }; Returns: Json };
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

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
