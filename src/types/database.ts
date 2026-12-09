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
        ComputedFields: never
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
          created_at?: string
          created_by?: string | null
          destination?: string
          id?: string
          is_active?: boolean
          kind?: string
          label?: string
          last_scanned_at?: string | null
          restaurant_id?: string
          scan_count?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "access_points_branch_id_restaurant_id_fkey"
            columns: ["branch_id", "restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurant_branches"
            referencedColumns: ["id", "restaurant_id"]
          },
          {
            foreignKeyName: "access_points_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "access_points_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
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
          metadata: NonNullable<Json>
          request_id: string | null
          restaurant_id: string | null
          target_id: string | null
          target_type: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          actor_role?: string | null
          created_at?: string
          id?: never
          ip_hash?: string | null
          metadata?: NonNullable<Json>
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
          metadata?: NonNullable<Json>
          request_id?: string | null
          restaurant_id?: string | null
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      brand_page: {
        Row: {
          cta_label: string
          cta_note: string
          features: NonNullable<Json>
          features_title: string
          founder_bio: string
          founder_link_url: string | null
          founder_name: string
          founder_photo_url: string | null
          founder_role: string
          id: boolean
          intro: string
          links: NonNullable<Json>
          show_email: boolean
          show_whatsapp: boolean
          subtitle: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cta_label?: string
          cta_note?: string
          features?: NonNullable<Json>
          features_title?: string
          founder_bio?: string
          founder_link_url?: string | null
          founder_name?: string
          founder_photo_url?: string | null
          founder_role?: string
          id?: boolean
          intro?: string
          links?: NonNullable<Json>
          show_email?: boolean
          show_whatsapp?: boolean
          subtitle?: string
          updated_at?: string
        }
        Update: {
          cta_label?: string
          cta_note?: string
          features?: NonNullable<Json>
          features_title?: string
          founder_bio?: string
          founder_link_url?: string | null
          founder_name?: string
          founder_photo_url?: string | null
          founder_role?: string
          id?: boolean
          intro?: string
          links?: NonNullable<Json>
          show_email?: boolean
          show_whatsapp?: boolean
          subtitle?: string
          updated_at?: string
        }
        Relationships: []
      }
      business_categories: {
        Row: {
          created_at: string
          default_settings: NonNullable<Json>
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          starter_template: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_settings?: NonNullable<Json>
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          starter_template?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_settings?: NonNullable<Json>
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          starter_template?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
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
        ComputedFields: never
        Insert: {
          city?: string | null
          created_at?: string
          email: string
          handled_at?: string | null
          handled_by?: string | null
          id?: string
          message: string
          name: string
          phone?: string | null
          restaurant_name?: string | null
          status?: string
        }
        Update: {
          city?: string | null
          created_at?: string
          email?: string
          handled_at?: string | null
          handled_by?: string | null
          id?: string
          message?: string
          name?: string
          phone?: string | null
          restaurant_name?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "contact_requests_handled_by_fkey"
            columns: ["handled_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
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
        ComputedFields: never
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
          created_at?: string
          id?: never
          restaurant_id?: string
          session_hash?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "engagement_events_access_point_id_fkey"
            columns: ["access_point_id"]
            isOneToOne: false
            referencedRelation: "access_points"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "engagement_events_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback: {
        Row: {
          atmosphere_rating: number | null
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          food_rating: number | null
          highlights: string[]
          id: string
          message: string | null
          overall_rating: number
          photo_path: string | null
          restaurant_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          service_rating: number | null
          session_hash: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          atmosphere_rating?: number | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          food_rating?: number | null
          highlights?: string[]
          id?: string
          message?: string | null
          overall_rating: number
          photo_path?: string | null
          restaurant_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          service_rating?: number | null
          session_hash?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          atmosphere_rating?: number | null
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          food_rating?: number | null
          highlights?: string[]
          id?: string
          message?: string | null
          overall_rating?: number
          photo_path?: string | null
          restaurant_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          service_rating?: number | null
          session_hash?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "feedback_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "feedback_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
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
        ComputedFields: never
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
        ComputedFields: never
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
          {
            foreignKeyName: "menu_categories_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_items: {
        Row: {
          calories_kcal: number | null
          category_id: string
          compare_at_price_minor: number | null
          created_at: string
          currency: string
          description: string | null
          featured_badge: string | null
          id: string
          image_url: string | null
          is_available: boolean
          is_featured: boolean
          is_visible: boolean
          name: string
          prep_minutes: number | null
          price_minor: number
          restaurant_id: string
          serving_size: string | null
          sort_order: number
          tags: string[]
          updated_at: string
          variants: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          calories_kcal?: number | null
          category_id: string
          compare_at_price_minor?: number | null
          created_at?: string
          currency?: string
          description?: string | null
          featured_badge?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          is_featured?: boolean
          is_visible?: boolean
          name: string
          prep_minutes?: number | null
          price_minor: number
          restaurant_id: string
          serving_size?: string | null
          sort_order?: number
          tags?: string[]
          updated_at?: string
          variants?: NonNullable<Json>
        }
        Update: {
          calories_kcal?: number | null
          category_id?: string
          compare_at_price_minor?: number | null
          created_at?: string
          currency?: string
          description?: string | null
          featured_badge?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          is_featured?: boolean
          is_visible?: boolean
          name?: string
          prep_minutes?: number | null
          price_minor?: number
          restaurant_id?: string
          serving_size?: string | null
          sort_order?: number
          tags?: string[]
          updated_at?: string
          variants?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_category_id_restaurant_id_fkey"
            columns: ["category_id", "restaurant_id"]
            isOneToOne: false
            referencedRelation: "menu_categories"
            referencedColumns: ["id", "restaurant_id"]
          },
          {
            foreignKeyName: "menu_items_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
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
        ComputedFields: never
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
      payment_methods: {
        Row: {
          account_holder: string | null
          account_number: string | null
          bank_name: string | null
          created_at: string
          currency: string
          iban: string | null
          id: string
          instructions: string | null
          is_active: boolean
          name: string
          provider: string | null
          sort_order: number
          updated_at: string
          wallet_number: string | null
        }
        ComputedFields: never
        Insert: {
          account_holder?: string | null
          account_number?: string | null
          bank_name?: string | null
          created_at?: string
          currency?: string
          iban?: string | null
          id?: string
          instructions?: string | null
          is_active?: boolean
          name: string
          provider?: string | null
          sort_order?: number
          updated_at?: string
          wallet_number?: string | null
        }
        Update: {
          account_holder?: string | null
          account_number?: string | null
          bank_name?: string | null
          created_at?: string
          currency?: string
          iban?: string | null
          id?: string
          instructions?: string | null
          is_active?: boolean
          name?: string
          provider?: string | null
          sort_order?: number
          updated_at?: string
          wallet_number?: string | null
        }
        Relationships: []
      }
      plans: {
        Row: {
          billing_period: string
          contact_sales: boolean
          created_at: string
          currency: string
          description: string | null
          features: string[]
          id: string
          is_active: boolean
          is_featured: boolean
          limits: NonNullable<Json>
          name: string
          price_minor: number
          price_yearly_minor: number | null
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          billing_period?: string
          contact_sales?: boolean
          created_at?: string
          currency?: string
          description?: string | null
          features?: string[]
          id?: string
          is_active?: boolean
          is_featured?: boolean
          limits?: NonNullable<Json>
          name: string
          price_minor?: number
          price_yearly_minor?: number | null
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          billing_period?: string
          contact_sales?: boolean
          created_at?: string
          currency?: string
          description?: string | null
          features?: string[]
          id?: string
          is_active?: boolean
          is_featured?: boolean
          limits?: NonNullable<Json>
          name?: string
          price_minor?: number
          price_yearly_minor?: number | null
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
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
        ComputedFields: never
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
          opening_hours: NonNullable<Json>
          phone: string | null
          restaurant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_default?: boolean
          name: string
          opening_hours?: NonNullable<Json>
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
          opening_hours?: NonNullable<Json>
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
        ComputedFields: never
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
          notification_prefs: NonNullable<Json>
          privacy_prefs: NonNullable<Json>
          restaurant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          locale?: string
          notification_prefs?: NonNullable<Json>
          privacy_prefs?: NonNullable<Json>
          restaurant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          locale?: string
          notification_prefs?: NonNullable<Json>
          privacy_prefs?: NonNullable<Json>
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
        ComputedFields: never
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
      restaurant_subscriptions: {
        Row: {
          activated_by: string | null
          created_at: string
          created_by: string | null
          current_period_end: string | null
          current_period_start: string | null
          custom_limits: Json | null
          ends_at: string | null
          id: string
          notes: string | null
          plan_id: string
          price_snapshot_currency: string | null
          price_snapshot_minor: number | null
          restaurant_id: string
          starts_at: string
          status: string
          trial_ends_at: string | null
          trial_started_at: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activated_by?: string | null
          created_at?: string
          created_by?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          custom_limits?: Json | null
          ends_at?: string | null
          id?: string
          notes?: string | null
          plan_id: string
          price_snapshot_currency?: string | null
          price_snapshot_minor?: number | null
          restaurant_id: string
          starts_at?: string
          status?: string
          trial_ends_at?: string | null
          trial_started_at?: string | null
          updated_at?: string
        }
        Update: {
          activated_by?: string | null
          created_at?: string
          created_by?: string | null
          current_period_end?: string | null
          current_period_start?: string | null
          custom_limits?: Json | null
          ends_at?: string | null
          id?: string
          notes?: string | null
          plan_id?: string
          price_snapshot_currency?: string | null
          price_snapshot_minor?: number | null
          restaurant_id?: string
          starts_at?: string
          status?: string
          trial_ends_at?: string | null
          trial_started_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_subscriptions_activated_by_fkey"
            columns: ["activated_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "restaurant_subscriptions_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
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
        ComputedFields: never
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
          opening_hours: NonNullable<Json>
          phone: string | null
          section_visibility: NonNullable<Json>
          slug: string
          status: Database["public"]["Enums"]["restaurant_status"]
          suspended_at: string | null
          timezone: string
          updated_at: string
          website: string | null
        }
        ComputedFields: never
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
          opening_hours?: NonNullable<Json>
          phone?: string | null
          section_visibility?: NonNullable<Json>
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
          opening_hours?: NonNullable<Json>
          phone?: string | null
          section_visibility?: NonNullable<Json>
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
      subscription_notifications: {
        Row: {
          dedupe_key: string
          id: number
          kind: string
          restaurant_id: string
          sent_at: string
        }
        ComputedFields: never
        Insert: {
          dedupe_key: string
          id?: never
          kind: string
          restaurant_id: string
          sent_at?: string
        }
        Update: {
          dedupe_key?: string
          id?: never
          kind?: string
          restaurant_id?: string
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_notifications_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_payments: {
        Row: {
          amount_minor: number
          billing_interval: string
          created_at: string
          currency: string
          id: string
          internal_note: string | null
          payment_date: string | null
          payment_method_id: string
          plan_id: string
          proof_storage_path: string | null
          rejection_reason: string | null
          restaurant_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          submitted_at: string
          submitter_note: string | null
          subscription_id: string | null
          transaction_reference: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_minor: number
          billing_interval?: string
          created_at?: string
          currency?: string
          id?: string
          internal_note?: string | null
          payment_date?: string | null
          payment_method_id: string
          plan_id: string
          proof_storage_path?: string | null
          rejection_reason?: string | null
          restaurant_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string
          submitter_note?: string | null
          subscription_id?: string | null
          transaction_reference: string
          updated_at?: string
        }
        Update: {
          amount_minor?: number
          billing_interval?: string
          created_at?: string
          currency?: string
          id?: string
          internal_note?: string | null
          payment_date?: string | null
          payment_method_id?: string
          plan_id?: string
          proof_storage_path?: string | null
          rejection_reason?: string | null
          restaurant_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string
          submitter_note?: string | null
          subscription_id?: string | null
          transaction_reference?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_payments_payment_method_id_fkey"
            columns: ["payment_method_id"]
            isOneToOne: false
            referencedRelation: "payment_methods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_payments_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_payments_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_payments_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_payments_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "restaurant_subscriptions"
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
        ComputedFields: never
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
      accept_pending_invites: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      add_member: {
        Args: {
          p_restaurant: string
          p_role: Database["public"]["Enums"]["member_role"]
          p_user: string
        }
        Returns: string
      }
      admin_add_owner: {
        Args: { p_restaurant: string; p_user: string }
        Returns: string
      }
      admin_create_restaurant: {
        Args: {
          p_address?: string
          p_approve?: boolean
          p_category: string
          p_city?: string
          p_name: string
          p_owner: string
          p_phone?: string
          p_slug: string
        }
        Returns: string
      }
      admin_delete_payment_method: {
        Args: { p_id: string }
        Returns: undefined
      }
      admin_extend_trial: {
        Args: { p_days: number; p_reason: string; p_restaurant: string }
        Returns: undefined
      }
      admin_note_payment: {
        Args: { p_id: string; p_note: string }
        Returns: undefined
      }
      admin_review_payment: {
        Args: { p_approve: boolean; p_id: string; p_reason?: string }
        Returns: string
      }
      admin_save_payment_method: {
        Args: {
          p_account_holder?: string
          p_account_number?: string
          p_bank_name?: string
          p_currency?: string
          p_iban?: string
          p_id?: string
          p_instructions?: string
          p_is_active?: boolean
          p_name: string
          p_provider?: string
          p_sort_order?: number
          p_wallet_number?: string
        }
        Returns: string
      }
      admin_set_platform_admin: {
        Args: { p_grant: boolean; p_user: string }
        Returns: undefined
      }
      admin_set_restaurant_status: {
        Args: {
          p_reason?: string
          p_restaurant: string
          p_status: Database["public"]["Enums"]["restaurant_status"]
        }
        Returns: undefined
      }
      admin_set_subscription: {
        Args: {
          p_clear_custom_limits?: boolean
          p_custom_limits?: Json
          p_note?: string
          p_plan: string
          p_renews_at?: string
          p_restaurant: string
          p_status: string
        }
        Returns: string
      }
      admin_start_payment_review: { Args: { p_id: string }; Returns: undefined }
      can_manage_team: {
        Args: {
          p_restaurant: string
          p_role: Database["public"]["Enums"]["member_role"]
        }
        Returns: boolean
      }
      delete_access_point: {
        Args: { p_id: string; p_restaurant: string }
        Returns: undefined
      }
      delete_branch: {
        Args: { p_branch: string; p_restaurant: string }
        Returns: undefined
      }
      has_active_subscription: {
        Args: { p_restaurant: string }
        Returns: boolean
      }
      plan_usage: { Args: { p_restaurant: string }; Returns: Json }
      rate_limit_hit: {
        Args: { p_bucket: string; p_limit: number; p_window_seconds: number }
        Returns: boolean
      }
      record_scan: {
        Args: { p_access_point: string; p_session_hash: string }
        Returns: undefined
      }
      register_restaurant: {
        Args: {
          p_address: string
          p_category?: string
          p_city: string
          p_name: string
          p_phone: string
          p_slug: string
        }
        Returns: string
      }
      reorder_menu_categories: {
        Args: { p_ids: string[]; p_menu: string }
        Returns: number
      }
      reorder_menu_items: {
        Args: { p_category: string; p_ids: string[] }
        Returns: number
      }
      restaurant_engagement_daily: {
        Args: { p_from: string; p_restaurant: string; p_to: string }
        Returns: {
          day: string
          events: number
          type: string
          visitors: number
        }[]
      }
      restaurant_feedback_daily: {
        Args: { p_from: string; p_restaurant: string; p_to: string }
        Returns: {
          day: string
          rating: number
          responses: number
        }[]
      }
      restaurant_has_wifi: { Args: { p_restaurant: string }; Returns: boolean }
      restaurant_public_rating: {
        Args: { p_restaurant: string }
        Returns: {
          average: number
          total: number
        }[]
      }
      restaurant_scans_by_access_point: {
        Args: { p_from: string; p_restaurant: string; p_to: string }
        Returns: {
          access_point_id: string
          scans: number
        }[]
      }
      restaurant_wifi_ssid: { Args: { p_restaurant: string }; Returns: string }
      save_social_links: {
        Args: { p_links: Json; p_remove: string[]; p_restaurant: string }
        Returns: number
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
      submit_payment: {
        Args: {
          p_amount: number
          p_currency: string
          p_interval?: string
          p_method: string
          p_note?: string
          p_payment_date?: string
          p_plan: string
          p_proof_path?: string
          p_reference: string
          p_restaurant: string
        }
        Returns: string
      }
      subscriptions_maintenance: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      update_member_role: {
        Args: {
          p_member: string
          p_role: Database["public"]["Enums"]["member_role"]
        }
        Returns: undefined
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
