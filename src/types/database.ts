// Generated from Supabase schema (project kriyplhzbsveafxbutew). Do not edit by hand.
// Regenerate with `pnpm db:types` after every migration.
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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      access_points: {
        Row: {
          branch_id: string | null
          code: string
          created_at: string
          created_by: string | null
          destination: string
          id: string
          is_active: boolean
          kind: string
          label: string
          last_scanned_at: string | null
          restaurant_id: string
          scan_count: number
          updated_at: string
        }
        Insert: {
          branch_id?: string | null
          code: string
          created_at?: string
          created_by?: string | null
          destination?: string
          id?: string
          is_active?: boolean
          kind?: string
          label: string
          last_scanned_at?: string | null
          restaurant_id: string
          scan_count?: number
          updated_at?: string
        }
        Update: {
          branch_id?: string | null
          code?: string
          destination?: string
          is_active?: boolean
          kind?: string
          label?: string
        }
        Relationships: [
          {
            foreignKeyName: "access_points_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      contact_requests: {
        Row: {
          city: string | null
          created_at: string
          email: string
          handled_at: string | null
          handled_by: string | null
          id: string
          message: string
          name: string
          phone: string | null
          restaurant_name: string | null
          status: string
        }
        Insert: {
          city?: string | null
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          phone?: string | null
          restaurant_name?: string | null
          status?: string
        }
        Update: {
          status?: string
        }
        Relationships: []
      }
      engagement_events: {
        Row: {
          access_point_id: string | null
          created_at: string
          id: number
          restaurant_id: string
          session_hash: string | null
          type: string
        }
        Insert: {
          access_point_id?: string | null
          created_at?: string
          id?: never
          restaurant_id: string
          session_hash?: string | null
          type: string
        }
        Update: {
          access_point_id?: string | null
          session_hash?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "engagement_events_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagement_events_access_point_id_fkey"
            columns: ["access_point_id"]
            isOneToOne: false
            referencedRelation: "access_points"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          actor_role: string | null
          created_at: string
          id: number
          ip_hash: string | null
          metadata: Json
          request_id: string | null
          restaurant_id: string | null
          target_id: string | null
          target_type: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          actor_role?: string | null
          created_at?: string
          id?: never
          ip_hash?: string | null
          metadata?: Json
          request_id?: string | null
          restaurant_id?: string | null
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          actor_role?: string | null
          created_at?: string
          id?: never
          ip_hash?: string | null
          metadata?: Json
          request_id?: string | null
          restaurant_id?: string | null
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_logs_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      business_categories: {
        Row: {
          created_at: string
          default_settings: Json
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          starter_template: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          default_settings?: Json
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          starter_template?: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_settings?: Json
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          starter_template?: Json
          updated_at?: string
        }
        Relationships: []
      }
      feedback: {
        Row: {
          atmosphere_rating: number | null
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          food_rating: number | null
          id: string
          message: string | null
          overall_rating: number
          restaurant_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          service_rating: number | null
          session_hash: string | null
          status: string
          updated_at: string
        }
        Insert: {
          atmosphere_rating?: number | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          food_rating?: number | null
          id?: string
          message?: string | null
          overall_rating: number
          restaurant_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          service_rating?: number | null
          session_hash?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "feedback_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      member_branches: {
        Row: {
          branch_id: string
          created_at: string
          member_id: string
          restaurant_id: string
        }
        Insert: {
          branch_id: string
          created_at?: string
          member_id: string
          restaurant_id: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          member_id?: string
          restaurant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "member_branches_branch_id_restaurant_id_fkey"
            columns: ["branch_id", "restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurant_branches"
            referencedColumns: ["id", "restaurant_id"]
          },
          {
            foreignKeyName: "member_branches_member_id_restaurant_id_fkey"
            columns: ["member_id", "restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurant_members"
            referencedColumns: ["id", "restaurant_id"]
          },
        ]
      }
      menus: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          name: string
          restaurant_id: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          restaurant_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          restaurant_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "menus_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_visible: boolean
          menu_id: string
          name: string
          restaurant_id: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_visible?: boolean
          menu_id: string
          name: string
          restaurant_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_visible?: boolean
          menu_id?: string
          name?: string
          restaurant_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "menu_categories_menu_id_restaurant_id_fkey"
            columns: ["menu_id", "restaurant_id"]
            isOneToOne: false
            referencedRelation: "menus"
            referencedColumns: ["id", "restaurant_id"]
          },
        ]
      }
      menu_items: {
        Row: {
          category_id: string
          created_at: string
          currency: string
          description: string | null
          id: string
          image_url: string | null
          is_available: boolean
          is_featured: boolean
          is_visible: boolean
          name: string
          price_minor: number
          restaurant_id: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          category_id: string
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          is_featured?: boolean
          is_visible?: boolean
          name: string
          price_minor: number
          restaurant_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          is_featured?: boolean
          is_visible?: boolean
          name?: string
          price_minor?: number
          restaurant_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_category_id_restaurant_id_fkey"
            columns: ["category_id", "restaurant_id"]
            isOneToOne: false
            referencedRelation: "menu_categories"
            referencedColumns: ["id", "restaurant_id"]
          },
        ]
      }
      plans: {
        Row: {
          billing_period: string
          created_at: string
          currency: string
          description: string | null
          id: string
          is_active: boolean
          limits: Json
          name: string
          price_minor: number
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          billing_period?: string
          currency?: string
          description?: string | null
          id?: string
          is_active?: boolean
          limits?: Json
          name: string
          price_minor?: number
          slug: string
          sort_order?: number
        }
        Update: {
          billing_period?: string
          description?: string | null
          is_active?: boolean
          limits?: Json
          name?: string
          price_minor?: number
          sort_order?: number
        }
        Relationships: []
      }
      restaurant_subscriptions: {
        Row: {
          created_at: string
          created_by: string | null
          ends_at: string | null
          id: string
          notes: string | null
          plan_id: string
          restaurant_id: string
          starts_at: string
          status: string
          updated_at: string
        }
        Insert: {
          created_by?: string | null
          ends_at?: string | null
          id?: string
          notes?: string | null
          plan_id: string
          restaurant_id: string
          starts_at?: string
          status?: string
        }
        Update: {
          ends_at?: string | null
          notes?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_subscriptions_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      restaurant_branches: {
        Row: {
          address: string | null
          city: string | null
          created_at: string
          id: string
          is_active: boolean
          is_default: boolean
          name: string
          opening_hours: Json
          phone: string | null
          restaurant_id: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          city?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          name: string
          opening_hours?: Json
          phone?: string | null
          restaurant_id: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          city?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          name?: string
          opening_hours?: Json
          phone?: string | null
          restaurant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_branches_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_members: {
        Row: {
          activated_at: string | null
          created_at: string
          deactivated_at: string | null
          id: string
          invite_expires_at: string | null
          invite_token_hash: string | null
          invited_by: string | null
          invited_email: string | null
          restaurant_id: string
          role: Database["public"]["Enums"]["member_role"]
          status: Database["public"]["Enums"]["member_status"]
          updated_at: string
          user_id: string | null
        }
        Insert: {
          activated_at?: string | null
          created_at?: string
          deactivated_at?: string | null
          id?: string
          invite_expires_at?: string | null
          invite_token_hash?: string | null
          invited_by?: string | null
          invited_email?: string | null
          restaurant_id: string
          role: Database["public"]["Enums"]["member_role"]
          status?: Database["public"]["Enums"]["member_status"]
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          activated_at?: string | null
          created_at?: string
          deactivated_at?: string | null
          id?: string
          invite_expires_at?: string | null
          invite_token_hash?: string | null
          invited_by?: string | null
          invited_email?: string | null
          restaurant_id?: string
          role?: Database["public"]["Enums"]["member_role"]
          status?: Database["public"]["Enums"]["member_status"]
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_members_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_members_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_settings: {
        Row: {
          created_at: string
          locale: string
          notification_prefs: Json
          privacy_prefs: Json
          restaurant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          locale?: string
          notification_prefs?: Json
          privacy_prefs?: Json
          restaurant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          locale?: string
          notification_prefs?: Json
          privacy_prefs?: Json
          restaurant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_settings_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: true
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_social_links: {
        Row: {
          created_at: string
          id: string
          platform: string
          restaurant_id: string
          sort_order: number
          updated_at: string
          url: string
        }
        Insert: {
          created_at?: string
          id?: string
          platform: string
          restaurant_id: string
          sort_order?: number
          updated_at?: string
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          platform?: string
          restaurant_id?: string
          sort_order?: number
          updated_at?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_social_links_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_wifi: {
        Row: {
          branch_id: string | null
          created_at: string
          id: string
          is_visible: boolean
          password_ciphertext: string | null
          restaurant_id: string
          security: string
          ssid: string
          updated_at: string
        }
        Insert: {
          branch_id?: string | null
          created_at?: string
          id?: string
          is_visible?: boolean
          password_ciphertext?: string | null
          restaurant_id: string
          security?: string
          ssid: string
          updated_at?: string
        }
        Update: {
          branch_id?: string | null
          created_at?: string
          id?: string
          is_visible?: boolean
          password_ciphertext?: string | null
          restaurant_id?: string
          security?: string
          ssid?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_wifi_branch_id_restaurant_id_fkey"
            columns: ["branch_id", "restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurant_branches"
            referencedColumns: ["id", "restaurant_id"]
          },
          {
            foreignKeyName: "restaurant_wifi_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurants: {
        Row: {
          address: string | null
          approved_at: string | null
          archived_at: string | null
          category_id: string | null
          city: string | null
          country: string
          cover_url: string | null
          created_at: string
          created_by: string | null
          currency: string
          description: string | null
          email: string | null
          google_maps_url: string | null
          google_review_url: string | null
          id: string
          is_published: boolean
          logo_url: string | null
          name: string
          opening_hours: Json
          phone: string | null
          section_visibility: Json
          slug: string
          status: Database["public"]["Enums"]["restaurant_status"]
          suspended_at: string | null
          timezone: string
          updated_at: string
          website: string | null
        }
        Insert: {
          address?: string | null
          approved_at?: string | null
          archived_at?: string | null
          category_id?: string | null
          city?: string | null
          country?: string
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          description?: string | null
          email?: string | null
          google_maps_url?: string | null
          google_review_url?: string | null
          id?: string
          is_published?: boolean
          logo_url?: string | null
          name: string
          opening_hours?: Json
          phone?: string | null
          section_visibility?: Json
          slug: string
          status?: Database["public"]["Enums"]["restaurant_status"]
          suspended_at?: string | null
          timezone?: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          address?: string | null
          approved_at?: string | null
          archived_at?: string | null
          category_id?: string | null
          city?: string | null
          country?: string
          cover_url?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          description?: string | null
          email?: string | null
          google_maps_url?: string | null
          google_review_url?: string | null
          id?: string
          is_published?: boolean
          logo_url?: string | null
          name?: string
          opening_hours?: Json
          phone?: string | null
          section_visibility?: Json
          slug?: string
          status?: Database["public"]["Enums"]["restaurant_status"]
          suspended_at?: string | null
          timezone?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "restaurants_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "business_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurants_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          granted_by: string | null
          id: string
          revoked_at: string | null
          role: Database["public"]["Enums"]["platform_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          granted_by?: string | null
          id?: string
          revoked_at?: string | null
          role: Database["public"]["Enums"]["platform_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string | null
          id?: string
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["platform_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_granted_by_fkey"
            columns: ["granted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_roles_user_id_fkey"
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
      accept_pending_invites: { Args: never; Returns: number }
      add_member: {
        Args: {
          p_restaurant: string
          p_role: Database["public"]["Enums"]["member_role"]
          p_user: string
        }
        Returns: string
      }
      admin_add_owner: { Args: { p_restaurant: string; p_user: string }; Returns: string }
      admin_set_platform_admin: { Args: { p_grant: boolean; p_user: string }; Returns: undefined }
      admin_create_restaurant: {
        Args: { p_category: string | null; p_name: string; p_owner: string; p_slug: string }
        Returns: string
      }
      admin_set_restaurant_status: {
        Args: {
          p_reason?: string | null
          p_restaurant: string
          p_status: Database["public"]["Enums"]["restaurant_status"]
        }
        Returns: undefined
      }
      can_manage_team: {
        Args: {
          p_restaurant: string
          p_role: Database["public"]["Enums"]["member_role"]
        }
        Returns: boolean
      }
      record_scan: { Args: { p_access_point: string; p_session_hash: string }; Returns: undefined }
      register_restaurant: {
        Args: {
          p_address: string
          p_category: string | null
          p_city: string
          p_name: string
          p_phone: string
          p_slug: string
        }
        Returns: string
      }
      reorder_menu_categories: { Args: { p_ids: string[]; p_menu: string }; Returns: number }
      reorder_menu_items: { Args: { p_category: string; p_ids: string[] }; Returns: number }
      restaurant_has_wifi: { Args: { p_restaurant: string }; Returns: boolean }
      restaurant_public_rating: {
        Args: { p_restaurant: string }
        Returns: { average: number; total: number }[]
      }
      restaurant_engagement_daily: {
        Args: { p_from: string; p_restaurant: string; p_to: string }
        Returns: { day: string; events: number; type: string | null; visitors: number }[]
      }
      restaurant_feedback_daily: {
        Args: { p_from: string; p_restaurant: string; p_to: string }
        Returns: { day: string; rating: number; responses: number }[]
      }
      restaurant_scans_by_access_point: {
        Args: { p_from: string; p_restaurant: string; p_to: string }
        Returns: { access_point_id: string; scans: number }[]
      }
      set_member_active: {
        Args: { p_active: boolean; p_member: string }
        Returns: undefined
      }
      set_member_branches: {
        Args: { p_branches: string[]; p_member: string }
        Returns: undefined
      }
      set_menu_item_availability: {
        Args: { p_available: boolean; p_item: string }
        Returns: undefined
      }
      update_member_role: {
        Args: {
          p_member: string
          p_role: Database["public"]["Enums"]["member_role"]
        }
        Returns: undefined
      }
      rate_limit_hit: {
        Args: { p_bucket: string; p_limit: number; p_window_seconds: number }
        Returns: boolean
      }
    }
    Enums: {
      member_role: "owner" | "manager" | "staff"
      member_status: "invited" | "active" | "deactivated"
      platform_role: "super_admin"
      restaurant_status: "pending" | "active" | "suspended" | "archived"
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
    Enums: {
      member_role: ["owner", "manager", "staff"],
      member_status: ["invited", "active", "deactivated"],
      platform_role: ["super_admin"],
      restaurant_status: ["pending", "active", "suspended", "archived"],
    },
  },
} as const
