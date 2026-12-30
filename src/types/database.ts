
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "access_points": {
                  Row: {
                    "branch_id": string | null,"code": string,"created_at": string,"created_by": string | null,"destination": string,"id": string,"is_active": boolean,"kind": string,"label": string,"last_scanned_at": string | null,"restaurant_id": string,"scan_count": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "branch_id"?: string | null,"code": string,"created_at"?: string,"created_by"?: string | null,"destination"?: string,"id"?: string,"is_active"?: boolean,"kind"?: string,"label": string,"last_scanned_at"?: string | null,"restaurant_id": string,"scan_count"?: number,"updated_at"?: string
                  }
                  Update: {
                    "branch_id"?: string | null,"code"?: string,"created_at"?: string,"created_by"?: string | null,"destination"?: string,"id"?: string,"is_active"?: boolean,"kind"?: string,"label"?: string,"last_scanned_at"?: string | null,"restaurant_id"?: string,"scan_count"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "access_points_branch_id_restaurant_id_fkey"
      columns: ["branch_id","restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurant_branches"
      referencedColumns: ["id","restaurant_id"]
    },{
      foreignKeyName: "access_points_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "access_points_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"analytics_customer_stats": {
                  Row: {
                    "customer_id": string,"first_seen": string,"last_seen": string,"restaurant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "customer_id": string,"first_seen": string,"last_seen": string,"restaurant_id": string
                  }
                  Update: {
                    "customer_id"?: string,"first_seen"?: string,"last_seen"?: string,"restaurant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "analytics_customer_stats_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "analytics_customer_stats_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"analytics_daily": {
                  Row: {
                    "branch_id": string | null,"cards_completed": number,"day": string,"new_customers": number,"orders_paid": number,"orders_placed": number,"restaurant_id": string,"returning_customers": number,"revenue_paid_minor": number,"rewards_issued": number,"rewards_redeemed": number,"stamps_earned": number,"updated_at": string,"visits": number
                  }
                  ComputedFields: never
                  Insert: {
                    "branch_id"?: string | null,"cards_completed"?: number,"day": string,"new_customers"?: number,"orders_paid"?: number,"orders_placed"?: number,"restaurant_id": string,"returning_customers"?: number,"revenue_paid_minor"?: number,"rewards_issued"?: number,"rewards_redeemed"?: number,"stamps_earned"?: number,"updated_at"?: string,"visits"?: number
                  }
                  Update: {
                    "branch_id"?: string | null,"cards_completed"?: number,"day"?: string,"new_customers"?: number,"orders_paid"?: number,"orders_placed"?: number,"restaurant_id"?: string,"returning_customers"?: number,"revenue_paid_minor"?: number,"rewards_issued"?: number,"rewards_redeemed"?: number,"stamps_earned"?: number,"updated_at"?: string,"visits"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "analytics_daily_branch_id_fkey"
      columns: ["branch_id"]
isOneToOne: false
      referencedRelation: "restaurant_branches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "analytics_daily_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"analytics_hourly": {
                  Row: {
                    "branch_id": string | null,"day": string,"hour": number,"restaurant_id": string,"visits": number
                  }
                  ComputedFields: never
                  Insert: {
                    "branch_id"?: string | null,"day": string,"hour": number,"restaurant_id": string,"visits": number
                  }
                  Update: {
                    "branch_id"?: string | null,"day"?: string,"hour"?: number,"restaurant_id"?: string,"visits"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "analytics_hourly_branch_id_fkey"
      columns: ["branch_id"]
isOneToOne: false
      referencedRelation: "restaurant_branches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "analytics_hourly_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"analytics_item_daily": {
                  Row: {
                    "branch_id": string | null,"day": string,"menu_item_id": string,"orders": number,"qty": number,"restaurant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "branch_id"?: string | null,"day": string,"menu_item_id": string,"orders": number,"qty": number,"restaurant_id": string
                  }
                  Update: {
                    "branch_id"?: string | null,"day"?: string,"menu_item_id"?: string,"orders"?: number,"qty"?: number,"restaurant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "analytics_item_daily_branch_id_fkey"
      columns: ["branch_id"]
isOneToOne: false
      referencedRelation: "restaurant_branches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "analytics_item_daily_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"audit_logs": {
                  Row: {
                    "action": string,"actor_id": string | null,"actor_role": string | null,"created_at": string,"id": number,"ip_hash": string | null,"metadata": NonNullable<Json>,"request_id": string | null,"restaurant_id": string | null,"target_id": string | null,"target_type": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"actor_id"?: string | null,"actor_role"?: string | null,"created_at"?: string,"id"?: never,"ip_hash"?: string | null,"metadata"?: NonNullable<Json>,"request_id"?: string | null,"restaurant_id"?: string | null,"target_id"?: string | null,"target_type"?: string | null
                  }
                  Update: {
                    "action"?: string,"actor_id"?: string | null,"actor_role"?: string | null,"created_at"?: string,"id"?: never,"ip_hash"?: string | null,"metadata"?: NonNullable<Json>,"request_id"?: string | null,"restaurant_id"?: string | null,"target_id"?: string | null,"target_type"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"brand_page": {
                  Row: {
                    "cta_label": string,"cta_note": string,"features": NonNullable<Json>,"features_title": string,"founder_bio": string,"founder_link_url": string | null,"founder_name": string,"founder_photo_url": string | null,"founder_role": string,"id": boolean,"intro": string,"links": NonNullable<Json>,"show_email": boolean,"show_whatsapp": boolean,"subtitle": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "cta_label"?: string,"cta_note"?: string,"features"?: NonNullable<Json>,"features_title"?: string,"founder_bio"?: string,"founder_link_url"?: string | null,"founder_name"?: string,"founder_photo_url"?: string | null,"founder_role"?: string,"id"?: boolean,"intro"?: string,"links"?: NonNullable<Json>,"show_email"?: boolean,"show_whatsapp"?: boolean,"subtitle"?: string,"updated_at"?: string
                  }
                  Update: {
                    "cta_label"?: string,"cta_note"?: string,"features"?: NonNullable<Json>,"features_title"?: string,"founder_bio"?: string,"founder_link_url"?: string | null,"founder_name"?: string,"founder_photo_url"?: string | null,"founder_role"?: string,"id"?: boolean,"intro"?: string,"links"?: NonNullable<Json>,"show_email"?: boolean,"show_whatsapp"?: boolean,"subtitle"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"broadcasts": {
                  Row: {
                    "audience_count": number | null,"cancelled_at": string | null,"cancelled_by": string | null,"capped_count": number,"channels": (string)[],"claimed_at": string | null,"created_at": string,"created_by": string | null,"enqueued_at": string | null,"failed_count": number,"finished_at": string | null,"id": string,"reason": string | null,"restaurant_id": string,"scheduled_at": string,"segment": NonNullable<Json>,"sent_count": number,"skipped_count": number,"status": string,"template": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "audience_count"?: number | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"capped_count"?: number,"channels": (string)[],"claimed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"enqueued_at"?: string | null,"failed_count"?: number,"finished_at"?: string | null,"id"?: string,"reason"?: string | null,"restaurant_id": string,"scheduled_at": string,"segment": NonNullable<Json>,"sent_count"?: number,"skipped_count"?: number,"status"?: string,"template": NonNullable<Json>
                  }
                  Update: {
                    "audience_count"?: number | null,"cancelled_at"?: string | null,"cancelled_by"?: string | null,"capped_count"?: number,"channels"?: (string)[],"claimed_at"?: string | null,"created_at"?: string,"created_by"?: string | null,"enqueued_at"?: string | null,"failed_count"?: number,"finished_at"?: string | null,"id"?: string,"reason"?: string | null,"restaurant_id"?: string,"scheduled_at"?: string,"segment"?: NonNullable<Json>,"sent_count"?: number,"skipped_count"?: number,"status"?: string,"template"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "broadcasts_cancelled_by_fkey"
      columns: ["cancelled_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "broadcasts_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "broadcasts_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"business_categories": {
                  Row: {
                    "created_at": string,"default_settings": NonNullable<Json>,"id": string,"is_active": boolean,"name": string,"slug": string,"sort_order": number,"starter_template": NonNullable<Json>,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"default_settings"?: NonNullable<Json>,"id"?: string,"is_active"?: boolean,"name": string,"slug": string,"sort_order"?: number,"starter_template"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"default_settings"?: NonNullable<Json>,"id"?: string,"is_active"?: boolean,"name"?: string,"slug"?: string,"sort_order"?: number,"starter_template"?: NonNullable<Json>,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"consents": {
                  Row: {
                    "customer_id": string,"granted_at": string,"id": string,"restaurant_id": string | null,"revoked_at": string | null,"source": string,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "customer_id": string,"granted_at"?: string,"id"?: string,"restaurant_id"?: string | null,"revoked_at"?: string | null,"source": string,"type": string
                  }
                  Update: {
                    "customer_id"?: string,"granted_at"?: string,"id"?: string,"restaurant_id"?: string | null,"revoked_at"?: string | null,"source"?: string,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "consents_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "consents_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"contact_requests": {
                  Row: {
                    "city": string | null,"created_at": string,"email": string,"handled_at": string | null,"handled_by": string | null,"id": string,"message": string,"name": string,"phone": string | null,"restaurant_name": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "city"?: string | null,"created_at"?: string,"email": string,"handled_at"?: string | null,"handled_by"?: string | null,"id"?: string,"message": string,"name": string,"phone"?: string | null,"restaurant_name"?: string | null,"status"?: string
                  }
                  Update: {
                    "city"?: string | null,"created_at"?: string,"email"?: string,"handled_at"?: string | null,"handled_by"?: string | null,"id"?: string,"message"?: string,"name"?: string,"phone"?: string | null,"restaurant_name"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "contact_requests_handled_by_fkey"
      columns: ["handled_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"customer_devices": {
                  Row: {
                    "created_at": string,"customer_id": string,"id": string,"last_seen_at": string,"secret_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"customer_id": string,"id"?: string,"last_seen_at"?: string,"secret_hash": string
                  }
                  Update: {
                    "created_at"?: string,"customer_id"?: string,"id"?: string,"last_seen_at"?: string,"secret_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "customer_devices_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    }
                  ]
                },"customers": {
                  Row: {
                    "birth_day": number | null,"birth_month": number | null,"created_at": string,"deleted_at": string | null,"email": string | null,"id": string,"merged_into": string | null,"name": string | null,"updated_at": string,"verified_at": string | null,"whatsapp_e164": string | null,"whatsapp_user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "birth_day"?: number | null,"birth_month"?: number | null,"created_at"?: string,"deleted_at"?: string | null,"email"?: string | null,"id"?: string,"merged_into"?: string | null,"name"?: string | null,"updated_at"?: string,"verified_at"?: string | null,"whatsapp_e164"?: string | null,"whatsapp_user_id"?: string | null
                  }
                  Update: {
                    "birth_day"?: number | null,"birth_month"?: number | null,"created_at"?: string,"deleted_at"?: string | null,"email"?: string | null,"id"?: string,"merged_into"?: string | null,"name"?: string | null,"updated_at"?: string,"verified_at"?: string | null,"whatsapp_e164"?: string | null,"whatsapp_user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "customers_merged_into_fkey"
      columns: ["merged_into"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    }
                  ]
                },"devices": {
                  Row: {
                    "branch_id": string,"created_at": string,"id": string,"label": string,"last_seen_at": string | null,"registered_by": string | null,"restaurant_id": string,"revoked_at": string | null,"revoked_by": string | null,"secret_hash": string
                  }
                  ComputedFields: never
                  Insert: {
                    "branch_id": string,"created_at"?: string,"id"?: string,"label": string,"last_seen_at"?: string | null,"registered_by"?: string | null,"restaurant_id": string,"revoked_at"?: string | null,"revoked_by"?: string | null,"secret_hash": string
                  }
                  Update: {
                    "branch_id"?: string,"created_at"?: string,"id"?: string,"label"?: string,"last_seen_at"?: string | null,"registered_by"?: string | null,"restaurant_id"?: string,"revoked_at"?: string | null,"revoked_by"?: string | null,"secret_hash"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "devices_branch_id_restaurant_id_fkey"
      columns: ["branch_id","restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurant_branches"
      referencedColumns: ["id","restaurant_id"]
    },{
      foreignKeyName: "devices_registered_by_fkey"
      columns: ["registered_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "devices_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "devices_revoked_by_fkey"
      columns: ["revoked_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"engagement_events": {
                  Row: {
                    "access_point_id": string | null,"created_at": string,"id": number,"restaurant_id": string,"session_hash": string | null,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "access_point_id"?: string | null,"created_at"?: string,"id"?: never,"restaurant_id": string,"session_hash"?: string | null,"type": string
                  }
                  Update: {
                    "access_point_id"?: string | null,"created_at"?: string,"id"?: never,"restaurant_id"?: string,"session_hash"?: string | null,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "engagement_events_access_point_id_fkey"
      columns: ["access_point_id"]
isOneToOne: false
      referencedRelation: "access_points"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "engagement_events_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"event_deliveries": {
                  Row: {
                    "attempts": number,"claim_token": string | null,"created_at": string,"done_at": string | null,"event_id": string,"handler": string,"id": string,"last_attempt_at": string | null,"last_error": string | null,"locked_until": string | null,"next_attempt_at": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"claim_token"?: string | null,"created_at"?: string,"done_at"?: string | null,"event_id": string,"handler": string,"id"?: string,"last_attempt_at"?: string | null,"last_error"?: string | null,"locked_until"?: string | null,"next_attempt_at"?: string,"status"?: string
                  }
                  Update: {
                    "attempts"?: number,"claim_token"?: string | null,"created_at"?: string,"done_at"?: string | null,"event_id"?: string,"handler"?: string,"id"?: string,"last_attempt_at"?: string | null,"last_error"?: string | null,"locked_until"?: string | null,"next_attempt_at"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "event_deliveries_event_id_fkey"
      columns: ["event_id"]
isOneToOne: false
      referencedRelation: "events"
      referencedColumns: ["id"]
    }
                  ]
                },"event_subscriptions": {
                  Row: {
                    "active": boolean,"created_at": string,"event_type": string,"handler": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"created_at"?: string,"event_type": string,"handler": string
                  }
                  Update: {
                    "active"?: boolean,"created_at"?: string,"event_type"?: string,"handler"?: string
                  }
                  Relationships: [
                    
                  ]
                },"events": {
                  Row: {
                    "actor_id": string | null,"actor_type": string,"branch_id": string | null,"id": string,"idempotency_key": string,"occurred_at": string,"payload": NonNullable<Json>,"recorded_at": string,"restaurant_id": string | null,"schema_version": number,"subject_id": string | null,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_id"?: string | null,"actor_type"?: string,"branch_id"?: string | null,"id"?: string,"idempotency_key": string,"occurred_at"?: string,"payload"?: NonNullable<Json>,"recorded_at"?: string,"restaurant_id"?: string | null,"schema_version"?: number,"subject_id"?: string | null,"type": string
                  }
                  Update: {
                    "actor_id"?: string | null,"actor_type"?: string,"branch_id"?: string | null,"id"?: string,"idempotency_key"?: string,"occurred_at"?: string,"payload"?: NonNullable<Json>,"recorded_at"?: string,"restaurant_id"?: string | null,"schema_version"?: number,"subject_id"?: string | null,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "events_branch_id_fkey"
      columns: ["branch_id"]
isOneToOne: false
      referencedRelation: "restaurant_branches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "events_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"feedback": {
                  Row: {
                    "atmosphere_rating": number | null,"contact_email": string | null,"contact_name": string | null,"contact_phone": string | null,"created_at": string,"food_rating": number | null,"highlights": (string)[],"id": string,"message": string | null,"overall_rating": number,"photo_path": string | null,"restaurant_id": string,"reviewed_at": string | null,"reviewed_by": string | null,"service_rating": number | null,"session_hash": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "atmosphere_rating"?: number | null,"contact_email"?: string | null,"contact_name"?: string | null,"contact_phone"?: string | null,"created_at"?: string,"food_rating"?: number | null,"highlights"?: (string)[],"id"?: string,"message"?: string | null,"overall_rating": number,"photo_path"?: string | null,"restaurant_id": string,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"service_rating"?: number | null,"session_hash"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "atmosphere_rating"?: number | null,"contact_email"?: string | null,"contact_name"?: string | null,"contact_phone"?: string | null,"created_at"?: string,"food_rating"?: number | null,"highlights"?: (string)[],"id"?: string,"message"?: string | null,"overall_rating"?: number,"photo_path"?: string | null,"restaurant_id"?: string,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"service_rating"?: number | null,"session_hash"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "feedback_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "feedback_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"loyalty_cards": {
                  Row: {
                    "closed_at": string | null,"completed_count": number,"created_at": string,"customer_id": string,"id": string,"last_stamp_at": string | null,"program_id": string,"restaurant_id": string,"stamps": number,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "closed_at"?: string | null,"completed_count"?: number,"created_at"?: string,"customer_id": string,"id"?: string,"last_stamp_at"?: string | null,"program_id": string,"restaurant_id": string,"stamps"?: number,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "closed_at"?: string | null,"completed_count"?: number,"created_at"?: string,"customer_id"?: string,"id"?: string,"last_stamp_at"?: string | null,"program_id"?: string,"restaurant_id"?: string,"stamps"?: number,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "loyalty_cards_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loyalty_cards_program_id_fkey"
      columns: ["program_id"]
isOneToOne: false
      referencedRelation: "loyalty_programs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loyalty_cards_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"loyalty_counter_codes": {
                  Row: {
                    "card_id": string,"code_hash": string,"created_at": string,"customer_id": string,"expires_at": string,"restaurant_id": string,"stamped_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "card_id": string,"code_hash": string,"created_at"?: string,"customer_id": string,"expires_at": string,"restaurant_id": string,"stamped_at"?: string | null
                  }
                  Update: {
                    "card_id"?: string,"code_hash"?: string,"created_at"?: string,"customer_id"?: string,"expires_at"?: string,"restaurant_id"?: string,"stamped_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "loyalty_counter_codes_card_id_fkey"
      columns: ["card_id"]
isOneToOne: false
      referencedRelation: "loyalty_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loyalty_counter_codes_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loyalty_counter_codes_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"loyalty_programs": {
                  Row: {
                    "branch_ids": (string)[],"cooldown_hours": number,"created_at": string,"created_by": string | null,"daily_cap": number,"id": string,"item_label": string | null,"kind": string,"restaurant_id": string,"reward_label": string,"reward_valid_days": number,"stamp_expiry_days": number | null,"stamps_required": number | null,"status": string,"template": string | null,"updated_at": string,"version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "branch_ids"?: (string)[],"cooldown_hours"?: number,"created_at"?: string,"created_by"?: string | null,"daily_cap"?: number,"id"?: string,"item_label"?: string | null,"kind": string,"restaurant_id": string,"reward_label": string,"reward_valid_days"?: number,"stamp_expiry_days"?: number | null,"stamps_required"?: number | null,"status"?: string,"template"?: string | null,"updated_at"?: string,"version"?: number
                  }
                  Update: {
                    "branch_ids"?: (string)[],"cooldown_hours"?: number,"created_at"?: string,"created_by"?: string | null,"daily_cap"?: number,"id"?: string,"item_label"?: string | null,"kind"?: string,"restaurant_id"?: string,"reward_label"?: string,"reward_valid_days"?: number,"stamp_expiry_days"?: number | null,"stamps_required"?: number | null,"status"?: string,"template"?: string | null,"updated_at"?: string,"version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "loyalty_programs_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loyalty_programs_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"loyalty_rewards": {
                  Row: {
                    "card_id": string | null,"customer_id": string,"id": string,"issued_at": string,"label": string,"perk_key": string | null,"program_id": string,"redeem_by": string,"redeemed_at": string | null,"redeemed_branch": string | null,"redeemed_by": string | null,"redeemed_device": string | null,"restaurant_id": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "card_id"?: string | null,"customer_id": string,"id"?: string,"issued_at"?: string,"label": string,"perk_key"?: string | null,"program_id": string,"redeem_by": string,"redeemed_at"?: string | null,"redeemed_branch"?: string | null,"redeemed_by"?: string | null,"redeemed_device"?: string | null,"restaurant_id": string,"status"?: string
                  }
                  Update: {
                    "card_id"?: string | null,"customer_id"?: string,"id"?: string,"issued_at"?: string,"label"?: string,"perk_key"?: string | null,"program_id"?: string,"redeem_by"?: string,"redeemed_at"?: string | null,"redeemed_branch"?: string | null,"redeemed_by"?: string | null,"redeemed_device"?: string | null,"restaurant_id"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "loyalty_rewards_card_id_fkey"
      columns: ["card_id"]
isOneToOne: false
      referencedRelation: "loyalty_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loyalty_rewards_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loyalty_rewards_program_id_fkey"
      columns: ["program_id"]
isOneToOne: false
      referencedRelation: "loyalty_programs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loyalty_rewards_redeemed_branch_fkey"
      columns: ["redeemed_branch"]
isOneToOne: false
      referencedRelation: "restaurant_branches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loyalty_rewards_redeemed_by_fkey"
      columns: ["redeemed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loyalty_rewards_redeemed_device_fkey"
      columns: ["redeemed_device"]
isOneToOne: false
      referencedRelation: "devices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loyalty_rewards_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"loyalty_transactions": {
                  Row: {
                    "actor_type": string,"actor_user": string | null,"amount": number,"branch_id": string | null,"card_id": string | null,"created_at": string,"customer_id": string,"device_id": string | null,"id": string,"idempotency_key": string,"kind": string,"program_id": string,"program_version": number,"restaurant_id": string,"reward_id": string | null,"source_event_id": string | null,"stamps_after": number | null
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_type": string,"actor_user"?: string | null,"amount": number,"branch_id"?: string | null,"card_id"?: string | null,"created_at"?: string,"customer_id": string,"device_id"?: string | null,"id"?: string,"idempotency_key": string,"kind": string,"program_id": string,"program_version": number,"restaurant_id": string,"reward_id"?: string | null,"source_event_id"?: string | null,"stamps_after"?: number | null
                  }
                  Update: {
                    "actor_type"?: string,"actor_user"?: string | null,"amount"?: number,"branch_id"?: string | null,"card_id"?: string | null,"created_at"?: string,"customer_id"?: string,"device_id"?: string | null,"id"?: string,"idempotency_key"?: string,"kind"?: string,"program_id"?: string,"program_version"?: number,"restaurant_id"?: string,"reward_id"?: string | null,"source_event_id"?: string | null,"stamps_after"?: number | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "loyalty_transactions_actor_user_fkey"
      columns: ["actor_user"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loyalty_transactions_branch_id_fkey"
      columns: ["branch_id"]
isOneToOne: false
      referencedRelation: "restaurant_branches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loyalty_transactions_card_id_fkey"
      columns: ["card_id"]
isOneToOne: false
      referencedRelation: "loyalty_cards"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loyalty_transactions_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loyalty_transactions_device_id_fkey"
      columns: ["device_id"]
isOneToOne: false
      referencedRelation: "devices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loyalty_transactions_program_id_fkey"
      columns: ["program_id"]
isOneToOne: false
      referencedRelation: "loyalty_programs"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loyalty_transactions_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "loyalty_transactions_reward_id_fkey"
      columns: ["reward_id"]
isOneToOne: false
      referencedRelation: "loyalty_rewards"
      referencedColumns: ["id"]
    }
                  ]
                },"member_branches": {
                  Row: {
                    "branch_id": string,"created_at": string,"member_id": string,"restaurant_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "branch_id": string,"created_at"?: string,"member_id": string,"restaurant_id": string
                  }
                  Update: {
                    "branch_id"?: string,"created_at"?: string,"member_id"?: string,"restaurant_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "member_branches_branch_id_restaurant_id_fkey"
      columns: ["branch_id","restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurant_branches"
      referencedColumns: ["id","restaurant_id"]
    },{
      foreignKeyName: "member_branches_member_id_restaurant_id_fkey"
      columns: ["member_id","restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurant_members"
      referencedColumns: ["id","restaurant_id"]
    }
                  ]
                },"menu_categories": {
                  Row: {
                    "created_at": string,"description": string | null,"id": string,"is_visible": boolean,"menu_id": string,"name": string,"restaurant_id": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"is_visible"?: boolean,"menu_id": string,"name": string,"restaurant_id": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"description"?: string | null,"id"?: string,"is_visible"?: boolean,"menu_id"?: string,"name"?: string,"restaurant_id"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "menu_categories_menu_id_restaurant_id_fkey"
      columns: ["menu_id","restaurant_id"]
isOneToOne: false
      referencedRelation: "menus"
      referencedColumns: ["id","restaurant_id"]
    },{
      foreignKeyName: "menu_categories_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"menu_import_runs": {
                  Row: {
                    "created_at": string,"error_code": string | null,"finished_at": string | null,"id": string,"items_found": number,"pages": number,"restaurant_id": string,"status": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"error_code"?: string | null,"finished_at"?: string | null,"id"?: string,"items_found"?: number,"pages"?: number,"restaurant_id": string,"status"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"error_code"?: string | null,"finished_at"?: string | null,"id"?: string,"items_found"?: number,"pages"?: number,"restaurant_id"?: string,"status"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "menu_import_runs_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"menu_items": {
                  Row: {
                    "calories_kcal": number | null,"category_id": string,"compare_at_price_minor": number | null,"created_at": string,"currency": string,"description": string | null,"featured_badge": string | null,"id": string,"image_url": string | null,"is_available": boolean,"is_featured": boolean,"is_visible": boolean,"name": string,"prep_minutes": number | null,"price_minor": number,"restaurant_id": string,"serving_size": string | null,"sort_order": number,"tags": (string)[],"updated_at": string,"variants": NonNullable<Json>
                  }
                  ComputedFields: never
                  Insert: {
                    "calories_kcal"?: number | null,"category_id": string,"compare_at_price_minor"?: number | null,"created_at"?: string,"currency"?: string,"description"?: string | null,"featured_badge"?: string | null,"id"?: string,"image_url"?: string | null,"is_available"?: boolean,"is_featured"?: boolean,"is_visible"?: boolean,"name": string,"prep_minutes"?: number | null,"price_minor": number,"restaurant_id": string,"serving_size"?: string | null,"sort_order"?: number,"tags"?: (string)[],"updated_at"?: string,"variants"?: NonNullable<Json>
                  }
                  Update: {
                    "calories_kcal"?: number | null,"category_id"?: string,"compare_at_price_minor"?: number | null,"created_at"?: string,"currency"?: string,"description"?: string | null,"featured_badge"?: string | null,"id"?: string,"image_url"?: string | null,"is_available"?: boolean,"is_featured"?: boolean,"is_visible"?: boolean,"name"?: string,"prep_minutes"?: number | null,"price_minor"?: number,"restaurant_id"?: string,"serving_size"?: string | null,"sort_order"?: number,"tags"?: (string)[],"updated_at"?: string,"variants"?: NonNullable<Json>
                  }
                  Relationships: [
                    {
      foreignKeyName: "menu_items_category_id_restaurant_id_fkey"
      columns: ["category_id","restaurant_id"]
isOneToOne: false
      referencedRelation: "menu_categories"
      referencedColumns: ["id","restaurant_id"]
    },{
      foreignKeyName: "menu_items_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"menus": {
                  Row: {
                    "created_at": string,"id": string,"is_active": boolean,"name": string,"restaurant_id": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"restaurant_id": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"restaurant_id"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "menus_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"notification_rules": {
                  Row: {
                    "channel": string,"class": string,"conditions": NonNullable<Json>,"enabled": boolean,"event_type": string,"id": string,"owner_can_toggle": boolean,"priority": number,"recipient": string,"restaurant_id": string | null,"rule_key": string,"template_key": string,"updated_at": string,"updated_by": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "channel": string,"class": string,"conditions"?: NonNullable<Json>,"enabled"?: boolean,"event_type": string,"id"?: string,"owner_can_toggle"?: boolean,"priority"?: number,"recipient": string,"restaurant_id"?: string | null,"rule_key": string,"template_key": string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Update: {
                    "channel"?: string,"class"?: string,"conditions"?: NonNullable<Json>,"enabled"?: boolean,"event_type"?: string,"id"?: string,"owner_can_toggle"?: boolean,"priority"?: number,"recipient"?: string,"restaurant_id"?: string | null,"rule_key"?: string,"template_key"?: string,"updated_at"?: string,"updated_by"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_rules_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_rules_updated_by_fkey"
      columns: ["updated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notification_templates": {
                  Row: {
                    "body": string,"channel": string,"key": string,"locale": string,"title": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "body": string,"channel": string,"key": string,"locale"?: string,"title": string,"updated_at"?: string
                  }
                  Update: {
                    "body"?: string,"channel"?: string,"key"?: string,"locale"?: string,"title"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"notification_user_prefs": {
                  Row: {
                    "enabled": boolean,"restaurant_id": string,"rule_key": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "enabled": boolean,"restaurant_id": string,"rule_key": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "enabled"?: boolean,"restaurant_id"?: string,"rule_key"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notification_user_prefs_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "notification_user_prefs_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "attempts": number,"channel": string,"class": string,"created_at": string,"event_id": string,"id": string,"not_before": string | null,"payload": NonNullable<Json>,"provider_message_id": string | null,"reason": string | null,"recipient_id": string,"recipient_kind": string,"restaurant_id": string | null,"rule_key": string,"sent_at": string | null,"status": string,"template_key": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"channel": string,"class": string,"created_at"?: string,"event_id": string,"id"?: string,"not_before"?: string | null,"payload"?: NonNullable<Json>,"provider_message_id"?: string | null,"reason"?: string | null,"recipient_id": string,"recipient_kind": string,"restaurant_id"?: string | null,"rule_key": string,"sent_at"?: string | null,"status"?: string,"template_key": string
                  }
                  Update: {
                    "attempts"?: number,"channel"?: string,"class"?: string,"created_at"?: string,"event_id"?: string,"id"?: string,"not_before"?: string | null,"payload"?: NonNullable<Json>,"provider_message_id"?: string | null,"reason"?: string | null,"recipient_id"?: string,"recipient_kind"?: string,"restaurant_id"?: string | null,"rule_key"?: string,"sent_at"?: string | null,"status"?: string,"template_key"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"order_items": {
                  Row: {
                    "id": string,"line_total_minor": number,"menu_item_id": string | null,"name": string,"note": string | null,"order_id": string,"position": number,"qty": number,"unit_price_minor": number,"variant_label": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"line_total_minor": number,"menu_item_id"?: string | null,"name": string,"note"?: string | null,"order_id": string,"position": number,"qty": number,"unit_price_minor": number,"variant_label"?: string | null
                  }
                  Update: {
                    "id"?: string,"line_total_minor"?: number,"menu_item_id"?: string | null,"name"?: string,"note"?: string | null,"order_id"?: string,"position"?: number,"qty"?: number,"unit_price_minor"?: number,"variant_label"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_items_menu_item_id_fkey"
      columns: ["menu_item_id"]
isOneToOne: false
      referencedRelation: "menu_items"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_items_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"order_status_history": {
                  Row: {
                    "actor_type": string,"actor_user": string | null,"at": string,"device_id": string | null,"from_status": string | null,"id": string,"order_id": string,"to_status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "actor_type": string,"actor_user"?: string | null,"at"?: string,"device_id"?: string | null,"from_status"?: string | null,"id"?: string,"order_id": string,"to_status": string
                  }
                  Update: {
                    "actor_type"?: string,"actor_user"?: string | null,"at"?: string,"device_id"?: string | null,"from_status"?: string | null,"id"?: string,"order_id"?: string,"to_status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_status_history_actor_user_fkey"
      columns: ["actor_user"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_status_history_device_id_fkey"
      columns: ["device_id"]
isOneToOne: false
      referencedRelation: "devices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_status_history_order_id_fkey"
      columns: ["order_id"]
isOneToOne: false
      referencedRelation: "orders"
      referencedColumns: ["id"]
    }
                  ]
                },"order_tables": {
                  Row: {
                    "active": boolean,"branch_id": string,"created_at": string,"id": string,"label": string,"restaurant_id": string,"tag_code": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"branch_id": string,"created_at"?: string,"id"?: string,"label": string,"restaurant_id": string,"tag_code": string,"updated_at"?: string
                  }
                  Update: {
                    "active"?: boolean,"branch_id"?: string,"created_at"?: string,"id"?: string,"label"?: string,"restaurant_id"?: string,"tag_code"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "order_tables_branch_id_fkey"
      columns: ["branch_id"]
isOneToOne: false
      referencedRelation: "restaurant_branches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "order_tables_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"orders": {
                  Row: {
                    "accepted_at": string | null,"branch_id": string,"client_key": string,"close_reason": string | null,"closed_at": string | null,"currency": string,"customer_id": string,"id": string,"local_day": string,"note": string | null,"paid_at": string | null,"placed_at": string,"restaurant_id": string,"served_at": string | null,"status": string,"table_id": string,"ticket": number,"total_minor": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "accepted_at"?: string | null,"branch_id": string,"client_key": string,"close_reason"?: string | null,"closed_at"?: string | null,"currency": string,"customer_id": string,"id"?: string,"local_day": string,"note"?: string | null,"paid_at"?: string | null,"placed_at"?: string,"restaurant_id": string,"served_at"?: string | null,"status"?: string,"table_id": string,"ticket": number,"total_minor": number,"updated_at"?: string
                  }
                  Update: {
                    "accepted_at"?: string | null,"branch_id"?: string,"client_key"?: string,"close_reason"?: string | null,"closed_at"?: string | null,"currency"?: string,"customer_id"?: string,"id"?: string,"local_day"?: string,"note"?: string | null,"paid_at"?: string | null,"placed_at"?: string,"restaurant_id"?: string,"served_at"?: string | null,"status"?: string,"table_id"?: string,"ticket"?: number,"total_minor"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "orders_branch_id_fkey"
      columns: ["branch_id"]
isOneToOne: false
      referencedRelation: "restaurant_branches"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "orders_table_id_fkey"
      columns: ["table_id"]
isOneToOne: false
      referencedRelation: "order_tables"
      referencedColumns: ["id"]
    }
                  ]
                },"payment_methods": {
                  Row: {
                    "account_holder": string | null,"account_number": string | null,"bank_name": string | null,"created_at": string,"currency": string,"iban": string | null,"id": string,"instructions": string | null,"is_active": boolean,"name": string,"provider": string | null,"sort_order": number,"updated_at": string,"wallet_number": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "account_holder"?: string | null,"account_number"?: string | null,"bank_name"?: string | null,"created_at"?: string,"currency"?: string,"iban"?: string | null,"id"?: string,"instructions"?: string | null,"is_active"?: boolean,"name": string,"provider"?: string | null,"sort_order"?: number,"updated_at"?: string,"wallet_number"?: string | null
                  }
                  Update: {
                    "account_holder"?: string | null,"account_number"?: string | null,"bank_name"?: string | null,"created_at"?: string,"currency"?: string,"iban"?: string | null,"id"?: string,"instructions"?: string | null,"is_active"?: boolean,"name"?: string,"provider"?: string | null,"sort_order"?: number,"updated_at"?: string,"wallet_number"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"plans": {
                  Row: {
                    "billing_period": string,"contact_sales": boolean,"created_at": string,"currency": string,"description": string | null,"features": (string)[],"id": string,"is_active": boolean,"is_featured": boolean,"limits": NonNullable<Json>,"name": string,"price_minor": number,"price_yearly_minor": number | null,"slug": string,"sort_order": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "billing_period"?: string,"contact_sales"?: boolean,"created_at"?: string,"currency"?: string,"description"?: string | null,"features"?: (string)[],"id"?: string,"is_active"?: boolean,"is_featured"?: boolean,"limits"?: NonNullable<Json>,"name": string,"price_minor"?: number,"price_yearly_minor"?: number | null,"slug": string,"sort_order"?: number,"updated_at"?: string
                  }
                  Update: {
                    "billing_period"?: string,"contact_sales"?: boolean,"created_at"?: string,"currency"?: string,"description"?: string | null,"features"?: (string)[],"id"?: string,"is_active"?: boolean,"is_featured"?: boolean,"limits"?: NonNullable<Json>,"name"?: string,"price_minor"?: number,"price_yearly_minor"?: number | null,"slug"?: string,"sort_order"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"profiles": {
                  Row: {
                    "avatar_url": string | null,"created_at": string,"email": string,"full_name": string | null,"id": string,"phone": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_url"?: string | null,"created_at"?: string,"email": string,"full_name"?: string | null,"id": string,"phone"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "avatar_url"?: string | null,"created_at"?: string,"email"?: string,"full_name"?: string | null,"id"?: string,"phone"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"push_subscriptions": {
                  Row: {
                    "auth": string,"created_at": string,"customer_id": string | null,"device_id": string | null,"endpoint": string,"id": string,"last_success_at": string | null,"p256dh": string,"platform": string,"revoked_at": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "auth": string,"created_at"?: string,"customer_id"?: string | null,"device_id"?: string | null,"endpoint": string,"id"?: string,"last_success_at"?: string | null,"p256dh": string,"platform"?: string,"revoked_at"?: string | null
                  }
                  Update: {
                    "auth"?: string,"created_at"?: string,"customer_id"?: string | null,"device_id"?: string | null,"endpoint"?: string,"id"?: string,"last_success_at"?: string | null,"p256dh"?: string,"platform"?: string,"revoked_at"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "push_subscriptions_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "push_subscriptions_device_id_fkey"
      columns: ["device_id"]
isOneToOne: false
      referencedRelation: "devices"
      referencedColumns: ["id"]
    }
                  ]
                },"restaurant_branches": {
                  Row: {
                    "address": string | null,"city": string | null,"created_at": string,"id": string,"is_active": boolean,"is_default": boolean,"name": string,"opening_hours": NonNullable<Json>,"phone": string | null,"restaurant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"city"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"is_default"?: boolean,"name": string,"opening_hours"?: NonNullable<Json>,"phone"?: string | null,"restaurant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "address"?: string | null,"city"?: string | null,"created_at"?: string,"id"?: string,"is_active"?: boolean,"is_default"?: boolean,"name"?: string,"opening_hours"?: NonNullable<Json>,"phone"?: string | null,"restaurant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "restaurant_branches_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"restaurant_members": {
                  Row: {
                    "activated_at": string | null,"created_at": string,"deactivated_at": string | null,"display_name": string | null,"id": string,"invite_expires_at": string | null,"invite_token_hash": string | null,"invited_by": string | null,"invited_email": string | null,"restaurant_id": string,"role": Database["public"]['Enums']["member_role"],"status": Database["public"]['Enums']["member_status"],"updated_at": string,"user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "activated_at"?: string | null,"created_at"?: string,"deactivated_at"?: string | null,"display_name"?: string | null,"id"?: string,"invite_expires_at"?: string | null,"invite_token_hash"?: string | null,"invited_by"?: string | null,"invited_email"?: string | null,"restaurant_id": string,"role": Database["public"]['Enums']["member_role"],"status"?: Database["public"]['Enums']["member_status"],"updated_at"?: string,"user_id"?: string | null
                  }
                  Update: {
                    "activated_at"?: string | null,"created_at"?: string,"deactivated_at"?: string | null,"display_name"?: string | null,"id"?: string,"invite_expires_at"?: string | null,"invite_token_hash"?: string | null,"invited_by"?: string | null,"invited_email"?: string | null,"restaurant_id"?: string,"role"?: Database["public"]['Enums']["member_role"],"status"?: Database["public"]['Enums']["member_status"],"updated_at"?: string,"user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "restaurant_members_invited_by_fkey"
      columns: ["invited_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "restaurant_members_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "restaurant_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"restaurant_settings": {
                  Row: {
                    "created_at": string,"locale": string,"notification_prefs": NonNullable<Json>,"privacy_prefs": NonNullable<Json>,"restaurant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"locale"?: string,"notification_prefs"?: NonNullable<Json>,"privacy_prefs"?: NonNullable<Json>,"restaurant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"locale"?: string,"notification_prefs"?: NonNullable<Json>,"privacy_prefs"?: NonNullable<Json>,"restaurant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "restaurant_settings_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: true
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"restaurant_social_links": {
                  Row: {
                    "created_at": string,"id": string,"platform": string,"restaurant_id": string,"sort_order": number,"updated_at": string,"url": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"platform": string,"restaurant_id": string,"sort_order"?: number,"updated_at"?: string,"url": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"platform"?: string,"restaurant_id"?: string,"sort_order"?: number,"updated_at"?: string,"url"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "restaurant_social_links_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"restaurant_subscriptions": {
                  Row: {
                    "activated_by": string | null,"created_at": string,"created_by": string | null,"current_period_end": string | null,"current_period_start": string | null,"custom_limits": Json | null,"ends_at": string | null,"id": string,"notes": string | null,"plan_id": string,"price_snapshot_currency": string | null,"price_snapshot_minor": number | null,"restaurant_id": string,"starts_at": string,"status": string,"trial_ends_at": string | null,"trial_started_at": string | null,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "activated_by"?: string | null,"created_at"?: string,"created_by"?: string | null,"current_period_end"?: string | null,"current_period_start"?: string | null,"custom_limits"?: Json | null,"ends_at"?: string | null,"id"?: string,"notes"?: string | null,"plan_id": string,"price_snapshot_currency"?: string | null,"price_snapshot_minor"?: number | null,"restaurant_id": string,"starts_at"?: string,"status"?: string,"trial_ends_at"?: string | null,"trial_started_at"?: string | null,"updated_at"?: string
                  }
                  Update: {
                    "activated_by"?: string | null,"created_at"?: string,"created_by"?: string | null,"current_period_end"?: string | null,"current_period_start"?: string | null,"custom_limits"?: Json | null,"ends_at"?: string | null,"id"?: string,"notes"?: string | null,"plan_id"?: string,"price_snapshot_currency"?: string | null,"price_snapshot_minor"?: number | null,"restaurant_id"?: string,"starts_at"?: string,"status"?: string,"trial_ends_at"?: string | null,"trial_started_at"?: string | null,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "restaurant_subscriptions_activated_by_fkey"
      columns: ["activated_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "restaurant_subscriptions_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "restaurant_subscriptions_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "plans"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "restaurant_subscriptions_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"restaurant_wifi": {
                  Row: {
                    "branch_id": string | null,"created_at": string,"id": string,"is_visible": boolean,"password_ciphertext": string | null,"restaurant_id": string,"security": string,"ssid": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "branch_id"?: string | null,"created_at"?: string,"id"?: string,"is_visible"?: boolean,"password_ciphertext"?: string | null,"restaurant_id": string,"security"?: string,"ssid": string,"updated_at"?: string
                  }
                  Update: {
                    "branch_id"?: string | null,"created_at"?: string,"id"?: string,"is_visible"?: boolean,"password_ciphertext"?: string | null,"restaurant_id"?: string,"security"?: string,"ssid"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "restaurant_wifi_branch_id_restaurant_id_fkey"
      columns: ["branch_id","restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurant_branches"
      referencedColumns: ["id","restaurant_id"]
    },{
      foreignKeyName: "restaurant_wifi_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"restaurants": {
                  Row: {
                    "address": string | null,"approved_at": string | null,"archived_at": string | null,"category_id": string | null,"city": string | null,"country": string,"cover_url": string | null,"created_at": string,"created_by": string | null,"currency": string,"description": string | null,"email": string | null,"google_maps_url": string | null,"google_review_url": string | null,"id": string,"is_published": boolean,"logo_url": string | null,"name": string,"opening_hours": NonNullable<Json>,"phone": string | null,"section_visibility": NonNullable<Json>,"slug": string,"status": Database["public"]['Enums']["restaurant_status"],"suspended_at": string | null,"timezone": string,"updated_at": string,"website": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"approved_at"?: string | null,"archived_at"?: string | null,"category_id"?: string | null,"city"?: string | null,"country"?: string,"cover_url"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"description"?: string | null,"email"?: string | null,"google_maps_url"?: string | null,"google_review_url"?: string | null,"id"?: string,"is_published"?: boolean,"logo_url"?: string | null,"name": string,"opening_hours"?: NonNullable<Json>,"phone"?: string | null,"section_visibility"?: NonNullable<Json>,"slug": string,"status"?: Database["public"]['Enums']["restaurant_status"],"suspended_at"?: string | null,"timezone"?: string,"updated_at"?: string,"website"?: string | null
                  }
                  Update: {
                    "address"?: string | null,"approved_at"?: string | null,"archived_at"?: string | null,"category_id"?: string | null,"city"?: string | null,"country"?: string,"cover_url"?: string | null,"created_at"?: string,"created_by"?: string | null,"currency"?: string,"description"?: string | null,"email"?: string | null,"google_maps_url"?: string | null,"google_review_url"?: string | null,"id"?: string,"is_published"?: boolean,"logo_url"?: string | null,"name"?: string,"opening_hours"?: NonNullable<Json>,"phone"?: string | null,"section_visibility"?: NonNullable<Json>,"slug"?: string,"status"?: Database["public"]['Enums']["restaurant_status"],"suspended_at"?: string | null,"timezone"?: string,"updated_at"?: string,"website"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "restaurants_category_id_fkey"
      columns: ["category_id"]
isOneToOne: false
      referencedRelation: "business_categories"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "restaurants_created_by_fkey"
      columns: ["created_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"role_permissions": {
                  Row: {
                    "permission": string,"role": Database["public"]['Enums']["member_role"]
                  }
                  ComputedFields: never
                  Insert: {
                    "permission": string,"role": Database["public"]['Enums']["member_role"]
                  }
                  Update: {
                    "permission"?: string,"role"?: Database["public"]['Enums']["member_role"]
                  }
                  Relationships: [
                    
                  ]
                },"staff_pins": {
                  Row: {
                    "failed_attempts": number,"locked_until": string | null,"member_id": string,"pin_hmac": string,"restaurant_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "failed_attempts"?: number,"locked_until"?: string | null,"member_id": string,"pin_hmac": string,"restaurant_id": string,"updated_at"?: string
                  }
                  Update: {
                    "failed_attempts"?: number,"locked_until"?: string | null,"member_id"?: string,"pin_hmac"?: string,"restaurant_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "staff_pins_member_id_restaurant_id_fkey"
      columns: ["member_id","restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurant_members"
      referencedColumns: ["id","restaurant_id"]
    }
                  ]
                },"staff_sessions": {
                  Row: {
                    "auth_session_id": string | null,"device_id": string,"end_reason": string | null,"ended_at": string | null,"id": string,"last_seen_at": string,"member_id": string,"restaurant_id": string,"started_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "auth_session_id"?: string | null,"device_id": string,"end_reason"?: string | null,"ended_at"?: string | null,"id"?: string,"last_seen_at"?: string,"member_id": string,"restaurant_id": string,"started_at"?: string
                  }
                  Update: {
                    "auth_session_id"?: string | null,"device_id"?: string,"end_reason"?: string | null,"ended_at"?: string | null,"id"?: string,"last_seen_at"?: string,"member_id"?: string,"restaurant_id"?: string,"started_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "staff_sessions_device_id_fkey"
      columns: ["device_id"]
isOneToOne: false
      referencedRelation: "devices"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "staff_sessions_member_id_restaurant_id_fkey"
      columns: ["member_id","restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurant_members"
      referencedColumns: ["id","restaurant_id"]
    }
                  ]
                },"subscription_notifications": {
                  Row: {
                    "dedupe_key": string,"id": number,"kind": string,"restaurant_id": string,"sent_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "dedupe_key": string,"id"?: never,"kind": string,"restaurant_id": string,"sent_at"?: string
                  }
                  Update: {
                    "dedupe_key"?: string,"id"?: never,"kind"?: string,"restaurant_id"?: string,"sent_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscription_notifications_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    }
                  ]
                },"subscription_payments": {
                  Row: {
                    "amount_minor": number,"billing_interval": string,"created_at": string,"currency": string,"id": string,"internal_note": string | null,"payment_date": string | null,"payment_method_id": string,"plan_id": string,"proof_storage_path": string | null,"rejection_reason": string | null,"restaurant_id": string,"reviewed_at": string | null,"reviewed_by": string | null,"status": string,"submitted_at": string,"submitter_note": string | null,"subscription_id": string | null,"transaction_reference": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount_minor": number,"billing_interval"?: string,"created_at"?: string,"currency"?: string,"id"?: string,"internal_note"?: string | null,"payment_date"?: string | null,"payment_method_id": string,"plan_id": string,"proof_storage_path"?: string | null,"rejection_reason"?: string | null,"restaurant_id": string,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: string,"submitted_at"?: string,"submitter_note"?: string | null,"subscription_id"?: string | null,"transaction_reference": string,"updated_at"?: string
                  }
                  Update: {
                    "amount_minor"?: number,"billing_interval"?: string,"created_at"?: string,"currency"?: string,"id"?: string,"internal_note"?: string | null,"payment_date"?: string | null,"payment_method_id"?: string,"plan_id"?: string,"proof_storage_path"?: string | null,"rejection_reason"?: string | null,"restaurant_id"?: string,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"status"?: string,"submitted_at"?: string,"submitter_note"?: string | null,"subscription_id"?: string | null,"transaction_reference"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "subscription_payments_payment_method_id_fkey"
      columns: ["payment_method_id"]
isOneToOne: false
      referencedRelation: "payment_methods"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscription_payments_plan_id_fkey"
      columns: ["plan_id"]
isOneToOne: false
      referencedRelation: "plans"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscription_payments_restaurant_id_fkey"
      columns: ["restaurant_id"]
isOneToOne: false
      referencedRelation: "restaurants"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscription_payments_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "subscription_payments_subscription_id_fkey"
      columns: ["subscription_id"]
isOneToOne: false
      referencedRelation: "restaurant_subscriptions"
      referencedColumns: ["id"]
    }
                  ]
                },"user_roles": {
                  Row: {
                    "created_at": string,"granted_by": string | null,"id": string,"revoked_at": string | null,"role": Database["public"]['Enums']["platform_role"],"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"granted_by"?: string | null,"id"?: string,"revoked_at"?: string | null,"role": Database["public"]['Enums']["platform_role"],"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"granted_by"?: string | null,"id"?: string,"revoked_at"?: string | null,"role"?: Database["public"]['Enums']["platform_role"],"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_roles_granted_by_fkey"
      columns: ["granted_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_roles_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"verification_requests": {
                  Row: {
                    "code_hash": string,"completed_at": string | null,"created_at": string,"customer_id": string,"expires_at": string,"id": string,"message_id": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "code_hash": string,"completed_at"?: string | null,"created_at"?: string,"customer_id": string,"expires_at": string,"id"?: string,"message_id"?: string | null,"status"?: string
                  }
                  Update: {
                    "code_hash"?: string,"completed_at"?: string | null,"created_at"?: string,"customer_id"?: string,"expires_at"?: string,"id"?: string,"message_id"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "verification_requests_customer_id_fkey"
      columns: ["customer_id"]
isOneToOne: false
      referencedRelation: "customers"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "accept_pending_invites":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"add_member":
{ Args: { "p_restaurant": string,"p_role": Database["public"]['Enums']["member_role"],"p_user": string }; Returns: string
                           },
"admin_add_owner":
{ Args: { "p_restaurant": string,"p_user": string }; Returns: string
                           },
"admin_create_restaurant":
{ Args: { "p_address"?: string,"p_approve"?: boolean,"p_category": string,"p_city"?: string,"p_name": string,"p_owner": string,"p_phone"?: string,"p_slug": string }; Returns: string
                           },
"admin_delete_payment_method":
{ Args: { "p_id": string }; Returns: undefined
                           },
"admin_extend_trial":
{ Args: { "p_days": number,"p_reason": string,"p_restaurant": string }; Returns: undefined
                           },
"admin_note_payment":
{ Args: { "p_id": string,"p_note": string }; Returns: undefined
                           },
"admin_replay_event_delivery":
{ Args: { "p_id": string }; Returns: undefined
                           },
"admin_review_payment":
{ Args: { "p_approve": boolean,"p_id": string,"p_reason"?: string }; Returns: string
                           },
"admin_save_payment_method":
{ Args: { "p_account_holder"?: string,"p_account_number"?: string,"p_bank_name"?: string,"p_currency"?: string,"p_iban"?: string,"p_id"?: string,"p_instructions"?: string,"p_is_active"?: boolean,"p_name": string,"p_provider"?: string,"p_sort_order"?: number,"p_wallet_number"?: string }; Returns: string
                           },
"admin_set_platform_admin":
{ Args: { "p_grant": boolean,"p_user": string }; Returns: undefined
                           },
"admin_set_restaurant_status":
{ Args: { "p_reason"?: string,"p_restaurant": string,"p_status": Database["public"]['Enums']["restaurant_status"] }; Returns: undefined
                           },
"admin_set_subscription":
{ Args: { "p_clear_custom_limits"?: boolean,"p_custom_limits"?: Json,"p_note"?: string,"p_plan": string,"p_renews_at"?: string,"p_restaurant": string,"p_status": string }; Returns: string
                           },
"admin_start_payment_review":
{ Args: { "p_id": string }; Returns: undefined
                           },
"analytics_apply_event":
{ Args: { "p_event": string }; Returns: undefined
                           },
"analytics_customer_recency":
{ Args: { "p_restaurant": string,"p_since": string }; Returns: {
              "customer_id": string,"recent": boolean
            }[]
                           },
"analytics_guest_summary":
{ Args: { "p_branch": string,"p_from": string,"p_restaurant": string,"p_to": string }; Returns: Json
                           },
"analytics_order_summary":
{ Args: { "p_branch": string,"p_from": string,"p_restaurant": string,"p_to": string }; Returns: Json
                           },
"analytics_recompute_day":
{ Args: { "p_day": string,"p_restaurant": string }; Returns: undefined
                           },
"analytics_weekly_digest":
{ Args: { "p_monday": string,"p_restaurant": string }; Returns: string
                           },
"broadcast_cancel":
{ Args: { "p_id": string }; Returns: undefined
                           },
"broadcast_claim_due":
{ Args: { "p_limit": number }; Returns: Json
                           },
"broadcast_create":
{ Args: { "p_body": string,"p_channels": (string)[],"p_restaurant": string,"p_scheduled_at": string,"p_segment": string,"p_title": string }; Returns: Json
                           },
"broadcast_enqueue":
{ Args: { "p_broadcast": string,"p_not_before": string,"p_recipients": Json }; Returns: Json
                           },
"broadcast_fail":
{ Args: { "p_broadcast": string,"p_reason": string }; Returns: undefined
                           },
"broadcast_list":
{ Args: { "p_restaurant": string }; Returns: Json
                           },
"broadcast_settle":
{ Args: Record<PropertyKey, never>; Returns: number
                           },
"broadcast_unsubscribe_target":
{ Args: { "p_notification": string }; Returns: Json
                           },
"can_manage_team":
{ Args: { "p_restaurant": string,"p_role": Database["public"]['Enums']["member_role"] }; Returns: boolean
                           },
"customer_complete_verification":
{ Args: { "p_code_hash": string,"p_message_id": string,"p_whatsapp": string,"p_whatsapp_user"?: string }; Returns: string
                           },
"customer_create":
{ Args: { "p_secret_hash": string }; Returns: Json
                           },
"customer_delete":
{ Args: { "p_secret_hash": string }; Returns: boolean
                           },
"customer_get":
{ Args: { "p_secret_hash": string }; Returns: Json
                           },
"customer_has_consent":
{ Args: { "p_customer": string,"p_restaurant": string,"p_type": string }; Returns: boolean
                           },
"customer_publish_birthdays":
{ Args: { "p_date": string }; Returns: number
                           },
"customer_set_consent":
{ Args: { "p_granted": boolean,"p_restaurant": string,"p_secret_hash": string,"p_source": string,"p_type": string }; Returns: Json
                           },
"customer_start_verification":
{ Args: { "p_code_hash": string,"p_secret_hash": string }; Returns: Json
                           },
"customer_update_profile":
{ Args: { "p_birth_day": number,"p_birth_month": number,"p_email": string,"p_name": string,"p_secret_hash": string }; Returns: Json
                           },
"customer_verification_status":
{ Args: { "p_request": string,"p_secret_hash": string }; Returns: string
                           },
"delete_access_point":
{ Args: { "p_id": string,"p_restaurant": string }; Returns: undefined
                           },
"delete_branch":
{ Args: { "p_branch": string,"p_restaurant": string }; Returns: undefined
                           },
"events_claim":
{ Args: { "p_lease_seconds"?: number,"p_limit"?: number }; Returns: {
              "actor_id": string,"actor_type": string,"attempt": number,"branch_id": string,"claim_token": string,"delivery_id": string,"event_id": string,"handler": string,"occurred_at": string,"payload": Json,"restaurant_id": string,"schema_version": number,"subject_id": string,"type": string
            }[]
                           },
"events_complete":
{ Args: { "p_claim_token": string,"p_delivery": string,"p_error"?: string }; Returns: string
                           },
"events_publish":
{ Args: { "p_actor_id"?: string,"p_actor_type"?: string,"p_branch"?: string,"p_idempotency_key": string,"p_occurred_at"?: string,"p_payload"?: Json,"p_restaurant"?: string,"p_subject_id"?: string,"p_type": string }; Returns: string
                           },
"events_run_scheduler":
{ Args: { "p_now"?: string }; Returns: number
                           },
"has_active_subscription":
{ Args: { "p_restaurant": string }; Returns: boolean
                           },
"identity_add_pin_staff":
{ Args: { "p_branches": (string)[],"p_name": string,"p_pin_hmac": string,"p_restaurant": string,"p_user": string }; Returns: string
                           },
"identity_bind_staff_session":
{ Args: { "p_staff_session": string }; Returns: boolean
                           },
"identity_branch_devices":
{ Args: { "p_branch": string }; Returns: (string)[]
                           },
"identity_broadcast_contact":
{ Args: { "p_channel": string,"p_customer": string,"p_restaurant": string }; Returns: Json
                           },
"identity_counter_staff":
{ Args: { "p_restaurant": string }; Returns: Json
                           },
"identity_customer_has_consent":
{ Args: { "p_customer": string,"p_restaurant": string,"p_type": string }; Returns: boolean
                           },
"identity_device_check":
{ Args: { "p_device": string,"p_secret_hash": string }; Returns: string
                           },
"identity_device_tiles":
{ Args: { "p_device": string,"p_secret_hash": string }; Returns: Json
                           },
"identity_end_staff_session":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"identity_marketing_audience":
{ Args: { "p_restaurant": string }; Returns: {
              "birth_month": number,"customer_id": string,"email": boolean,"push": boolean
            }[]
                           },
"identity_owner_contacts":
{ Args: { "p_restaurant": string }; Returns: Json
                           },
"identity_pin_lock_details":
{ Args: { "p_device": string,"p_member": string }; Returns: Json
                           },
"identity_pin_login":
{ Args: { "p_device": string,"p_member": string,"p_pin_hmac": string,"p_secret_hash": string }; Returns: Json
                           },
"identity_record_visit":
{ Args: { "p_restaurant": string,"p_secret_hash": string,"p_source": string }; Returns: boolean
                           },
"identity_register_device":
{ Args: { "p_branch": string,"p_label": string,"p_restaurant": string,"p_secret_hash": string }; Returns: string
                           },
"identity_remove_pin_staff":
{ Args: { "p_member": string }; Returns: undefined
                           },
"identity_revoke_device":
{ Args: { "p_device": string }; Returns: undefined
                           },
"identity_revoke_marketing_consent":
{ Args: { "p_customer": string,"p_restaurant": string,"p_type": string }; Returns: boolean
                           },
"identity_set_pin":
{ Args: { "p_member": string,"p_pin_hmac": string }; Returns: undefined
                           },
"identity_staff_menu":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"identity_staff_session":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"identity_staff_set_availability":
{ Args: { "p_available": boolean,"p_item": string }; Returns: string
                           },
"identity_unlock_staff":
{ Args: { "p_member": string }; Returns: undefined
                           },
"loyalty_card_ledger_stamps":
{ Args: { "p_card": string }; Returns: number
                           },
"loyalty_card_progress":
{ Args: { "p_card": string }; Returns: Json
                           },
"loyalty_card_view":
{ Args: { "p_customer": string,"p_restaurant": string }; Returns: Json
                           },
"loyalty_counter_open":
{ Args: { "p_branch": string,"p_code_hash": string }; Returns: Json
                           },
"loyalty_counter_redeem":
{ Args: { "p_branch": string,"p_code_hash": string,"p_reward": string }; Returns: string
                           },
"loyalty_counter_stamp":
{ Args: { "p_branch": string,"p_code_hash": string,"p_key": string }; Returns: Json
                           },
"loyalty_issue_counter_code":
{ Args: { "p_code_hash": string,"p_customer": string,"p_restaurant": string }; Returns: string
                           },
"loyalty_join":
{ Args: { "p_customer": string,"p_restaurant": string }; Returns: string
                           },
"loyalty_on_customer_birthday":
{ Args: { "p_customer": string,"p_event": string,"p_month": string }; Returns: number
                           },
"loyalty_on_customer_merged":
{ Args: { "p_event": string,"p_from": string,"p_into": string }; Returns: number
                           },
"loyalty_on_customer_verified":
{ Args: { "p_customer": string,"p_event": string }; Returns: number
                           },
"loyalty_on_daily":
{ Args: { "p_date": string,"p_event": string,"p_restaurant": string }; Returns: number
                           },
"loyalty_on_order_paid":
{ Args: { "p_actor": string,"p_branch": string,"p_customer": string,"p_event": string,"p_order": string,"p_restaurant": string }; Returns: string
                           },
"loyalty_on_order_voided":
{ Args: { "p_event": string,"p_order": string }; Returns: string
                           },
"loyalty_public_offer":
{ Args: { "p_restaurant": string }; Returns: Json
                           },
"loyalty_reward_summary":
{ Args: { "p_reward": string }; Returns: Json
                           },
"loyalty_reward_waiting_customers":
{ Args: { "p_restaurant": string }; Returns: string[]
                           },
"loyalty_save_program":
{ Args: { "p_branch_ids": (string)[],"p_cooldown_hours": number,"p_daily_cap": number,"p_item_label": string,"p_kind": string,"p_restaurant": string,"p_reward_label": string,"p_reward_valid_days": number,"p_stamp_expiry_days": number,"p_stamps_required": number,"p_status": string,"p_template": string }; Returns: string
                           },
"loyalty_wallet":
{ Args: { "p_customer": string }; Returns: Json
                           },
"menu_import_apply":
{ Args: { "p_menu": Json,"p_restaurant": string }; Returns: Json
                           },
"menu_import_finish":
{ Args: { "p_error": string,"p_items": number,"p_pages": number,"p_run": string,"p_status": string }; Returns: undefined
                           },
"menu_import_start":
{ Args: { "p_daily_limit": number,"p_restaurant": string }; Returns: string
                           },
"my_permissions":
{ Args: { "p_restaurant": string }; Returns: (string)[]
                           },
"notification_claim_due":
{ Args: { "p_limit": number }; Returns: {
              "attempts": number,
"channel": string,
"class": string,
"created_at": string,
"event_id": string,
"id": string,
"not_before": string | null,
"payload": NonNullable<Json>,
"provider_message_id": string | null,
"reason": string | null,
"recipient_id": string,
"recipient_kind": string,
"restaurant_id": string | null,
"rule_key": string,
"sent_at": string | null,
"status": string,
"template_key": string
            }[]
                          SetofOptions: {
        from: "*"
        to: "notifications"
        isOneToOne: false
        isSetofReturn: true
      } },
"notification_finish":
{ Args: { "p_id": string,"p_provider_id": string,"p_reason": string,"p_status": string }; Returns: undefined
                           },
"notification_forget_customer":
{ Args: { "p_customer": string }; Returns: undefined
                           },
"notification_guest_rules":
{ Args: { "p_restaurant": string }; Returns: Json
                           },
"notification_my_prefs":
{ Args: { "p_restaurant": string }; Returns: Json
                           },
"notification_on_customer_merged":
{ Args: { "p_from": string,"p_into": string }; Returns: undefined
                           },
"notification_opted_out":
{ Args: { "p_restaurant": string,"p_rule_key": string }; Returns: string[]
                           },
"notification_record":
{ Args: { "p_channel": string,"p_class": string,"p_event": string,"p_not_before": string,"p_payload": Json,"p_recipient": string,"p_recipient_kind": string,"p_restaurant": string,"p_rule": string,"p_template": string,"p_week_cap": number }; Returns: Json
                           },
"notification_rules_for":
{ Args: { "p_event_type": string,"p_restaurant": string }; Returns: {
              "channel": string,"class": string,"conditions": Json,"enabled": boolean,"recipient": string,"rule_key": string,"template_key": string
            }[]
                           },
"notification_set_my_pref":
{ Args: { "p_enabled": boolean,"p_restaurant": string,"p_rule_key": string }; Returns: undefined
                           },
"notification_set_rule":
{ Args: { "p_enabled": boolean,"p_restaurant": string,"p_rule_key": string }; Returns: undefined
                           },
"notification_templates_for":
{ Args: { "p_keys": (string)[] }; Returns: {
              "body": string,"key": string,"title": string
            }[]
                           },
"order_advance":
{ Args: { "p_order": string,"p_reason": string,"p_to": string }; Returns: string
                           },
"order_cancel_by_customer":
{ Args: { "p_customer": string,"p_order": string }; Returns: string
                           },
"order_for_customer":
{ Args: { "p_customer": string,"p_order": string }; Returns: Json
                           },
"order_live":
{ Args: { "p_branch": string,"p_restaurant": string }; Returns: Json
                           },
"order_on_customer_merged":
{ Args: { "p_from": string,"p_into": string }; Returns: number
                           },
"order_place":
{ Args: { "p_client_key": string,"p_customer": string,"p_items": Json,"p_note": string,"p_tag": string }; Returns: Json
                           },
"order_summary":
{ Args: { "p_order": string }; Returns: Json
                           },
"order_table_create":
{ Args: { "p_branch": string,"p_label": string,"p_restaurant": string,"p_tag": string }; Returns: string
                           },
"order_table_delete":
{ Args: { "p_table": string }; Returns: undefined
                           },
"order_table_lookup":
{ Args: { "p_tag": string }; Returns: Json
                           },
"order_table_update":
{ Args: { "p_active": boolean,"p_label": string,"p_new_tag": string,"p_table": string }; Returns: undefined
                           },
"order_tables_list":
{ Args: { "p_restaurant": string }; Returns: Json
                           },
"order_void":
{ Args: { "p_order": string,"p_reason": string }; Returns: string
                           },
"plan_usage":
{ Args: { "p_restaurant": string }; Returns: Json
                           },
"push_customers_with_device":
{ Args: { "p_customers": (string)[] }; Returns: string[]
                           },
"push_device_targets":
{ Args: { "p_devices": (string)[] }; Returns: {
              "auth": string,"endpoint": string,"id": string,"p256dh": string
            }[]
                           },
"push_mark":
{ Args: { "p_id": string,"p_ok": boolean }; Returns: undefined
                           },
"push_subscribe":
{ Args: { "p_auth": string,"p_customer": string,"p_endpoint": string,"p_p256dh": string,"p_platform": string }; Returns: string
                           },
"push_subscribe_device":
{ Args: { "p_auth": string,"p_device": string,"p_endpoint": string,"p_p256dh": string,"p_platform": string }; Returns: string
                           },
"push_subscriptions_for":
{ Args: { "p_customer": string }; Returns: {
              "auth": string,"endpoint": string,"id": string,"p256dh": string
            }[]
                           },
"push_unsubscribe":
{ Args: { "p_customer": string,"p_endpoint": string }; Returns: undefined
                           },
"push_unsubscribe_device":
{ Args: { "p_device": string }; Returns: undefined
                           },
"rate_limit_hit":
{ Args: { "p_bucket": string,"p_limit": number,"p_window_seconds": number }; Returns: boolean
                           },
"record_scan":
{ Args: { "p_access_point": string,"p_session_hash": string }; Returns: undefined
                           },
"register_restaurant":
{ Args: { "p_address": string,"p_category"?: string,"p_city": string,"p_name": string,"p_phone": string,"p_slug": string }; Returns: string
                           },
"reorder_menu_categories":
{ Args: { "p_ids": (string)[],"p_menu": string }; Returns: number
                           },
"reorder_menu_items":
{ Args: { "p_category": string,"p_ids": (string)[] }; Returns: number
                           },
"restaurant_engagement_daily":
{ Args: { "p_from": string,"p_restaurant": string,"p_to": string }; Returns: {
              "day": string,"events": number,"type": string,"visitors": number
            }[]
                           },
"restaurant_feedback_daily":
{ Args: { "p_from": string,"p_restaurant": string,"p_to": string }; Returns: {
              "day": string,"rating": number,"responses": number
            }[]
                           },
"restaurant_has_wifi":
{ Args: { "p_restaurant": string }; Returns: boolean
                           },
"restaurant_public_rating":
{ Args: { "p_restaurant": string }; Returns: {
              "average": number,"total": number
            }[]
                           },
"restaurant_scans_by_access_point":
{ Args: { "p_from": string,"p_restaurant": string,"p_to": string }; Returns: {
              "access_point_id": string,"scans": number
            }[]
                           },
"restaurant_wifi_ssid":
{ Args: { "p_restaurant": string }; Returns: string
                           },
"save_social_links":
{ Args: { "p_links": Json,"p_remove": (string)[],"p_restaurant": string }; Returns: number
                           },
"set_member_active":
{ Args: { "p_active": boolean,"p_member": string }; Returns: undefined
                           },
"set_member_branches":
{ Args: { "p_branches": (string)[],"p_member": string }; Returns: undefined
                           },
"set_menu_category_availability":
{ Args: { "p_available": boolean,"p_category": string,"p_items"?: (string)[],"p_restaurant": string }; Returns: (string)[]
                           },
"set_menu_item_availability":
{ Args: { "p_available": boolean,"p_item": string }; Returns: undefined
                           },
"submit_payment":
{ Args: { "p_amount": number,"p_currency": string,"p_interval"?: string,"p_method": string,"p_note"?: string,"p_payment_date"?: string,"p_plan": string,"p_proof_path"?: string,"p_reference": string,"p_restaurant": string }; Returns: string
                           },
"subscriptions_maintenance":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"update_member_role":
{ Args: { "p_member": string,"p_role": Database["public"]['Enums']["member_role"] }; Returns: undefined
                           }
          }
          Enums: {
            "member_role": "owner"|"manager"|"staff"|"pin_staff","member_status": "invited"|"active"|"deactivated","platform_role": "super_admin","restaurant_status": "pending"|"active"|"suspended"|"archived"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "member_role": ["owner", "manager", "staff", "pin_staff"],"member_status": ["invited", "active", "deactivated"],"platform_role": ["super_admin"],"restaurant_status": ["pending", "active", "suspended", "archived"]
          }
        }
} as const
