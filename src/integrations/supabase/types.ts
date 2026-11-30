export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      audit_events: {
        Row: {
          action: string
          created_at: string
          id: number
          user_id: string
        }
        Insert: {
          action: string
          created_at?: string
          id?: never
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          id?: never
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_profile_fk"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          code: string
          created_at: string
          id: string
          name: string
          user_id: string
        }
        Insert: {
          code: string
          created_at?: string
          id?: string
          name: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      goals: {
        Row: {
          category: string
          created_at: string
          deadline: string | null
          deleted_at: string | null
          description: string
          id: string
          milestones: Json
          progress: number
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          created_at?: string
          deadline?: string | null
          deleted_at?: string | null
          description?: string
          id?: string
          milestones?: Json
          progress?: number
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          deadline?: string | null
          deleted_at?: string | null
          description?: string
          id?: string
          milestones?: Json
          progress?: number
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "goals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      login_attempts: {
        Row: {
          attempted_at: string
          id: number
          key_hash: string
        }
        Insert: {
          attempted_at?: string
          id?: never
          key_hash: string
        }
        Update: {
          attempted_at?: string
          id?: never
          key_hash?: string
        }
        Relationships: []
      }
      owner_allowlist: {
        Row: {
          created_at: string
          email: string
        }
        Insert: {
          created_at?: string
          email: string
        }
        Update: {
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string
          full_name: string
          id: string
          onboarding_completed_at: string | null
          onboarding_data: Json
          onboarding_step: number
          owner_template_applied_at: string | null
          updated_at: string
          username: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          full_name?: string
          id: string
          onboarding_completed_at?: string | null
          onboarding_data?: Json
          onboarding_step?: number
          owner_template_applied_at?: string | null
          updated_at?: string
          username: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          full_name?: string
          id?: string
          onboarding_completed_at?: string | null
          onboarding_data?: Json
          onboarding_step?: number
          owner_template_applied_at?: string | null
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      projects: {
        Row: {
          created_at: string
          deadline: string | null
          deleted_at: string | null
          description: string | null
          id: string
          name: string
          notes: string | null
          objective: string | null
          priority: string
          progress: number
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          deadline?: string | null
          deleted_at?: string | null
          description?: string | null
          id?: string
          name: string
          notes?: string | null
          objective?: string | null
          priority?: string
          progress?: number
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          deadline?: string | null
          deleted_at?: string | null
          description?: string | null
          id?: string
          name?: string
          notes?: string | null
          objective?: string | null
          priority?: string
          progress?: number
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_profile_fk"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reserved_usernames: {
        Row: {
          username: string
        }
        Insert: {
          username: string
        }
        Update: {
          username?: string
        }
        Relationships: []
      }
      routine_blocks: {
        Row: {
          category: string
          created_at: string
          deleted_at: string | null
          end_time: string | null
          id: string
          items: string[]
          sort_order: number
          start_time: string
          title: string
          updated_at: string
          user_id: string
          weekdays: number[]
        }
        Insert: {
          category?: string
          created_at?: string
          deleted_at?: string | null
          end_time?: string | null
          id?: string
          items?: string[]
          sort_order?: number
          start_time: string
          title: string
          updated_at?: string
          user_id: string
          weekdays?: number[]
        }
        Update: {
          category?: string
          created_at?: string
          deleted_at?: string | null
          end_time?: string | null
          id?: string
          items?: string[]
          sort_order?: number
          start_time?: string
          title?: string
          updated_at?: string
          user_id?: string
          weekdays?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "routine_blocks_profile_fk"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      task_templates: {
        Row: {
          active: boolean
          category: string
          created_at: string
          deleted_at: string | null
          description: string | null
          ends_on: string | null
          id: string
          priority: string
          start_time: string | null
          starts_on: string
          title: string
          updated_at: string
          user_id: string
          weekdays: number[]
        }
        Insert: {
          active?: boolean
          category?: string
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          ends_on?: string | null
          id?: string
          priority?: string
          start_time?: string | null
          starts_on?: string
          title: string
          updated_at?: string
          user_id: string
          weekdays?: number[]
        }
        Update: {
          active?: boolean
          category?: string
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          ends_on?: string | null
          id?: string
          priority?: string
          start_time?: string | null
          starts_on?: string
          title?: string
          updated_at?: string
          user_id?: string
          weekdays?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "task_templates_profile_fk"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          category: string
          completed_at: string | null
          created_at: string
          deleted_at: string | null
          description: string | null
          due_date: string | null
          id: string
          priority: string
          project_id: string | null
          start_time: string | null
          status: string
          template_id: string | null
          title: string
          updated_at: string
          user_id: string
          version: number
        }
        Insert: {
          category?: string
          completed_at?: string | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          project_id?: string | null
          start_time?: string | null
          status?: string
          template_id?: string | null
          title: string
          updated_at?: string
          user_id: string
          version?: number
        }
        Update: {
          category?: string
          completed_at?: string | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          project_id?: string | null
          start_time?: string | null
          status?: string
          template_id?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "tasks_profile_fk"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "task_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      user_preferences: {
        Row: {
          accent: string
          ai_enabled: boolean
          ai_finance_allowed: boolean
          created_at: string
          dashboard_layout: Json
          day_start: string
          gamification_enabled: boolean
          haptics_enabled: boolean
          main_goal: string | null
          modules: Json
          notifications: Json
          organize_style: string | null
          sounds_enabled: boolean
          space_name: string
          theme: string
          time_format: string
          timezone: string
          updated_at: string
          user_id: string
          week_start: number
        }
        Insert: {
          accent?: string
          ai_enabled?: boolean
          ai_finance_allowed?: boolean
          created_at?: string
          dashboard_layout?: Json
          day_start?: string
          gamification_enabled?: boolean
          haptics_enabled?: boolean
          main_goal?: string | null
          modules?: Json
          notifications?: Json
          organize_style?: string | null
          sounds_enabled?: boolean
          space_name?: string
          theme?: string
          time_format?: string
          timezone?: string
          updated_at?: string
          user_id: string
          week_start?: number
        }
        Update: {
          accent?: string
          ai_enabled?: boolean
          ai_finance_allowed?: boolean
          created_at?: string
          dashboard_layout?: Json
          day_start?: string
          gamification_enabled?: boolean
          haptics_enabled?: boolean
          main_goal?: string | null
          modules?: Json
          notifications?: Json
          organize_style?: string | null
          sounds_enabled?: boolean
          space_name?: string
          theme?: string
          time_format?: string
          timezone?: string
          updated_at?: string
          user_id?: string
          week_start?: number
        }
        Relationships: [
          {
            foreignKeyName: "user_preferences_profile_fk"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notes: {
        Row: {
          category: string
          content: string
          created_at: string
          deleted_at: string | null
          id: string
          is_favorite: boolean
          title: string
          type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          category?: string
          content?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_favorite?: boolean
          title: string
          type?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          category?: string
          content?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          is_favorite?: boolean
          title?: string
          type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notes_profile_fk"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      weekly_focus: {
        Row: {
          at_time: string | null
          category: string
          created_at: string
          deleted_at: string | null
          id: string
          sort_order: number
          title: string
          updated_at: string
          user_id: string
          weekday: number
        }
        Insert: {
          at_time?: string | null
          category?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          sort_order?: number
          title: string
          updated_at?: string
          user_id: string
          weekday: number
        }
        Update: {
          at_time?: string | null
          category?: string
          created_at?: string
          deleted_at?: string | null
          id?: string
          sort_order?: number
          title?: string
          updated_at?: string
          user_id?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "weekly_focus_profile_fk"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      workout_plans: {
        Row: {
          at_time: string | null
          created_at: string
          deleted_at: string | null
          exercises: Json
          id: string
          kind: string
          sort_order: number
          title: string
          updated_at: string
          user_id: string
          weekday: number
        }
        Insert: {
          at_time?: string | null
          created_at?: string
          deleted_at?: string | null
          exercises?: Json
          id?: string
          kind?: string
          sort_order?: number
          title: string
          updated_at?: string
          user_id: string
          weekday: number
        }
        Update: {
          at_time?: string | null
          created_at?: string
          deleted_at?: string | null
          exercises?: Json
          id?: string
          kind?: string
          sort_order?: number
          title?: string
          updated_at?: string
          user_id?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "workout_plans_profile_fk"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_owner_template: { Args: { p_user: string }; Returns: undefined }
      check_username_allowed: {
        Args: { p_user_id: string; p_username: string }
        Returns: undefined
      }
      consume_login_attempt: { Args: { p_key_hash: string }; Returns: boolean }
      finish_onboarding: { Args: { p_data: Json }; Returns: undefined }
      maybe_apply_owner_template: {
        Args: { p_confirmed: string; p_email: string; p_user: string }
        Returns: undefined
      }
      username_available: { Args: { p_username: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
