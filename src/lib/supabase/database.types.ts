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
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: number
          metadata: NonNullable<Json>
          target_id: string | null
          target_type: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: never
          metadata?: NonNullable<Json>
          target_id?: string | null
          target_type?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: never
          metadata?: NonNullable<Json>
          target_id?: string | null
          target_type?: string | null
        }
        Relationships: []
      }
      blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "blocks_blocked_id_fkey"
            columns: ["blocked_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blocks_blocker_id_fkey"
            columns: ["blocker_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          author_id: string
          body: string
          created_at: string
          hidden_at: string | null
          hidden_by: string | null
          id: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          hidden_at?: string | null
          hidden_by?: string | null
          id?: string
          post_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          hidden_at?: string | null
          hidden_by?: string | null
          id?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_hidden_by_fkey"
            columns: ["hidden_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      communities: {
        Row: {
          created_at: string
          description: string | null
          hue: string
          id: string
          interest_category_id: number | null
          is_active: boolean
          kind: Database["public"]["Enums"]["community_kind"]
          member_count: number
          name: string
          rules: string[]
          slug: string
          tagline: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          hue?: string
          id?: string
          interest_category_id?: number | null
          is_active?: boolean
          kind: Database["public"]["Enums"]["community_kind"]
          member_count?: number
          name: string
          rules?: string[]
          slug: string
          tagline?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          hue?: string
          id?: string
          interest_category_id?: number | null
          is_active?: boolean
          kind?: Database["public"]["Enums"]["community_kind"]
          member_count?: number
          name?: string
          rules?: string[]
          slug?: string
          tagline?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "communities_interest_category_id_fkey"
            columns: ["interest_category_id"]
            isOneToOne: false
            referencedRelation: "interest_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      community_bans: {
        Row: {
          banned_by: string | null
          community_id: string
          created_at: string
          reason: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          banned_by?: string | null
          community_id: string
          created_at?: string
          reason?: string | null
          user_id: string
        }
        Update: {
          banned_by?: string | null
          community_id?: string
          created_at?: string
          reason?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_bans_banned_by_fkey"
            columns: ["banned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_bans_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_bans_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      community_members: {
        Row: {
          community_id: string
          joined_at: string
          role: Database["public"]["Enums"]["community_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          community_id: string
          joined_at?: string
          role?: Database["public"]["Enums"]["community_role"]
          user_id: string
        }
        Update: {
          community_id?: string
          joined_at?: string
          role?: Database["public"]["Enums"]["community_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_members_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      community_posts: {
        Row: {
          author_id: string
          body: string
          community_id: string
          created_at: string
          hidden_at: string | null
          hidden_by: string | null
          id: string
          is_anonymous: boolean
          kind: Database["public"]["Enums"]["post_kind"]
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          community_id: string
          created_at?: string
          hidden_at?: string | null
          hidden_by?: string | null
          id?: string
          is_anonymous?: boolean
          kind?: Database["public"]["Enums"]["post_kind"]
        }
        Update: {
          author_id?: string
          body?: string
          community_id?: string
          created_at?: string
          hidden_at?: string | null
          hidden_by?: string | null
          id?: string
          is_anonymous?: boolean
          kind?: Database["public"]["Enums"]["post_kind"]
        }
        Relationships: [
          {
            foreignKeyName: "community_posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_posts_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_posts_hidden_by_fkey"
            columns: ["hidden_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      connection_requests: {
        Row: {
          created_at: string
          id: string
          kind: string
          note: string | null
          recipient_id: string
          responded_at: string | null
          sender_id: string
          status: Database["public"]["Enums"]["connection_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          note?: string | null
          recipient_id: string
          responded_at?: string | null
          sender_id: string
          status?: Database["public"]["Enums"]["connection_status"]
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          note?: string | null
          recipient_id?: string
          responded_at?: string | null
          sender_id?: string
          status?: Database["public"]["Enums"]["connection_status"]
        }
        Relationships: [
          {
            foreignKeyName: "connection_requests_recipient_id_fkey"
            columns: ["recipient_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "connection_requests_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversation_members: {
        Row: {
          conversation_id: string
          last_read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          last_read_at?: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          last_read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversation_members_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversation_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      conversations: {
        Row: {
          created_at: string
          id: string
          last_message_at: string | null
          match_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          match_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          match_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: true
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      discovery_preferences: {
        Row: {
          max_tier: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          max_tier?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          max_tier?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "discovery_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      discovery_requests: {
        Row: {
          created_at: string
          id: number
          mode: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          mode: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: never
          mode?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "discovery_requests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      event_participants: {
        Row: {
          created_at: string
          event_id: string
          status: Database["public"]["Enums"]["rsvp_status"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          status?: Database["public"]["Enums"]["rsvp_status"]
          user_id: string
        }
        Update: {
          created_at?: string
          event_id?: string
          status?: Database["public"]["Enums"]["rsvp_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_participants_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          area_label: string
          cancelled_at: string | null
          capacity: number | null
          community_id: string
          created_at: string
          created_by: string | null
          description: string | null
          ends_at: string | null
          id: string
          starts_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          area_label: string
          cancelled_at?: string | null
          capacity?: number | null
          community_id: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          id?: string
          starts_at: string
          title: string
        }
        Update: {
          area_label?: string
          cancelled_at?: string | null
          capacity?: number | null
          community_id?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          ends_at?: string | null
          id?: string
          starts_at?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      interest_categories: {
        Row: {
          created_at: string
          description: string | null
          hue: string
          id: number
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          world_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          hue?: string
          id?: number
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          world_name: string
        }
        Update: {
          created_at?: string
          description?: string | null
          hue?: string
          id?: number
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          world_name?: string
        }
        Relationships: []
      }
      interest_options: {
        Row: {
          id: number
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          subcategory_id: number
        }
        ComputedFields: never
        Insert: {
          id?: number
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          subcategory_id: number
        }
        Update: {
          id?: number
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          subcategory_id?: number
        }
        Relationships: [
          {
            foreignKeyName: "interest_options_subcategory_id_fkey"
            columns: ["subcategory_id"]
            isOneToOne: false
            referencedRelation: "interest_subcategories"
            referencedColumns: ["id"]
          },
        ]
      }
      interest_subcategories: {
        Row: {
          category_id: number
          default_visibility: Database["public"]["Enums"]["interest_visibility"]
          id: number
          is_active: boolean
          kind: Database["public"]["Enums"]["subcategory_kind"]
          name: string
          prompt: string | null
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          category_id: number
          default_visibility?: Database["public"]["Enums"]["interest_visibility"]
          id?: number
          is_active?: boolean
          kind?: Database["public"]["Enums"]["subcategory_kind"]
          name: string
          prompt?: string | null
          slug: string
          sort_order?: number
        }
        Update: {
          category_id?: number
          default_visibility?: Database["public"]["Enums"]["interest_visibility"]
          id?: number
          is_active?: boolean
          kind?: Database["public"]["Enums"]["subcategory_kind"]
          name?: string
          prompt?: string | null
          slug?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "interest_subcategories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "interest_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      languages: {
        Row: {
          code: string
          is_active: boolean
          name: string
          native_name: string | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          code: string
          is_active?: boolean
          name: string
          native_name?: string | null
          sort_order?: number
        }
        Update: {
          code?: string
          is_active?: boolean
          name?: string
          native_name?: string | null
          sort_order?: number
        }
        Relationships: []
      }
      matches: {
        Row: {
          created_at: string
          ended_at: string | null
          id: string
          kind: string
          user_a: string
          user_b: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ended_at?: string | null
          id?: string
          kind: string
          user_a: string
          user_b: string
        }
        Update: {
          created_at?: string
          ended_at?: string | null
          id?: string
          kind?: string
          user_a?: string
          user_b?: string
        }
        Relationships: [
          {
            foreignKeyName: "matches_user_a_fkey"
            columns: ["user_a"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matches_user_b_fkey"
            columns: ["user_b"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          attachment: Json | null
          body: string
          conversation_id: string
          created_at: string
          hidden_at: string | null
          id: string
          kind: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          attachment?: Json | null
          body: string
          conversation_id: string
          created_at?: string
          hidden_at?: string | null
          id?: string
          kind?: string
          sender_id: string
        }
        Update: {
          attachment?: Json | null
          body?: string
          conversation_id?: string
          created_at?: string
          hidden_at?: string | null
          id?: string
          kind?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      moderation_actions: {
        Row: {
          action: string
          created_at: string
          id: string
          moderator_id: string | null
          reason: string | null
          report_id: string | null
          target_id: string | null
          target_type: string | null
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          id?: string
          moderator_id?: string | null
          reason?: string | null
          report_id?: string | null
          target_id?: string | null
          target_type?: string | null
          target_user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          moderator_id?: string | null
          reason?: string | null
          report_id?: string | null
          target_id?: string | null
          target_type?: string | null
          target_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "moderation_actions_moderator_id_fkey"
            columns: ["moderator_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_actions_report_id_fkey"
            columns: ["report_id"]
            isOneToOne: false
            referencedRelation: "reports"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "moderation_actions_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          community_activity: boolean
          connection_requests: boolean
          messages: boolean
          new_matches: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          community_activity?: boolean
          connection_requests?: boolean
          messages?: boolean
          new_matches?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          community_activity?: boolean
          connection_requests?: boolean
          messages?: boolean
          new_matches?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          kind: string
          link: string | null
          read_at: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          kind: string
          link?: string | null
          read_at?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          link?: string | null
          read_at?: string | null
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_members: {
        Row: {
          created_at: string
          note: string | null
          plan_id: string
          responded_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          note?: string | null
          plan_id: string
          responded_at?: string | null
          status: string
          user_id: string
        }
        Update: {
          created_at?: string
          note?: string | null
          plan_id?: string
          responded_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_members_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_messages: {
        Row: {
          body: string
          created_at: string
          hidden_at: string | null
          id: string
          plan_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          hidden_at?: string | null
          id?: string
          plan_id: string
          sender_id: string
        }
        Update: {
          body?: string
          created_at?: string
          hidden_at?: string | null
          id?: string
          plan_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_messages_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          area_label: string
          cancelled_at: string | null
          community_id: string | null
          created_at: string
          crew_size: number
          host_id: string
          id: string
          kind: string
          pitch: string | null
          starts_at: string
          tags: string[]
          title: string
        }
        ComputedFields: never
        Insert: {
          area_label: string
          cancelled_at?: string | null
          community_id?: string | null
          created_at?: string
          crew_size: number
          host_id: string
          id?: string
          kind: string
          pitch?: string | null
          starts_at: string
          tags?: string[]
          title: string
        }
        Update: {
          area_label?: string
          cancelled_at?: string | null
          community_id?: string | null
          created_at?: string
          crew_size?: number
          host_id?: string
          id?: string
          kind?: string
          pitch?: string | null
          starts_at?: string
          tags?: string[]
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "plans_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plans_host_id_fkey"
            columns: ["host_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      poll_options: {
        Row: {
          id: string
          label: string
          position: number
          post_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          label: string
          position: number
          post_id: string
        }
        Update: {
          id?: string
          label?: string
          position?: number
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "poll_options_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      poll_votes: {
        Row: {
          created_at: string
          option_id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          option_id: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          option_id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "poll_votes_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "poll_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "poll_votes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "poll_votes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_photos: {
        Row: {
          created_at: string
          height: number | null
          id: string
          path: string
          position: number
          user_id: string
          visibility: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          height?: number | null
          id?: string
          path: string
          position?: number
          user_id: string
          visibility?: string
          width?: number | null
        }
        Update: {
          created_at?: string
          height?: number | null
          id?: string
          path?: string
          position?: number
          user_id?: string
          visibility?: string
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "profile_photos_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_preferences: {
        Row: {
          age_max: number
          age_min: number
          chronotype: Database["public"]["Enums"]["chronotype"] | null
          conversation_depth:
            | Database["public"]["Enums"]["conversation_depth"]
            | null
          dating_genders: Database["public"]["Enums"]["gender"][]
          group_size: Database["public"]["Enums"]["group_size_pref"] | null
          intent: Database["public"]["Enums"]["connection_intent"] | null
          message_frequency:
            | Database["public"]["Enums"]["message_frequency"]
            | null
          multilingual_ok: boolean
          planning_style: Database["public"]["Enums"]["planning_style"] | null
          social_energy: Database["public"]["Enums"]["social_energy"] | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          age_max?: number
          age_min?: number
          chronotype?: Database["public"]["Enums"]["chronotype"] | null
          conversation_depth?:
            | Database["public"]["Enums"]["conversation_depth"]
            | null
          dating_genders?: Database["public"]["Enums"]["gender"][]
          group_size?: Database["public"]["Enums"]["group_size_pref"] | null
          intent?: Database["public"]["Enums"]["connection_intent"] | null
          message_frequency?:
            | Database["public"]["Enums"]["message_frequency"]
            | null
          multilingual_ok?: boolean
          planning_style?: Database["public"]["Enums"]["planning_style"] | null
          social_energy?: Database["public"]["Enums"]["social_energy"] | null
          updated_at?: string
          user_id: string
        }
        Update: {
          age_max?: number
          age_min?: number
          chronotype?: Database["public"]["Enums"]["chronotype"] | null
          conversation_depth?:
            | Database["public"]["Enums"]["conversation_depth"]
            | null
          dating_genders?: Database["public"]["Enums"]["gender"][]
          group_size?: Database["public"]["Enums"]["group_size_pref"] | null
          intent?: Database["public"]["Enums"]["connection_intent"] | null
          message_frequency?:
            | Database["public"]["Enums"]["message_frequency"]
            | null
          multilingual_ok?: boolean
          planning_style?: Database["public"]["Enums"]["planning_style"] | null
          social_energy?: Database["public"]["Enums"]["social_energy"] | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          account_status: Database["public"]["Enums"]["account_status"]
          adult_attested_at: string
          avatar: Json | null
          created_at: string
          date_of_birth: string
          gender: Database["public"]["Enums"]["gender"] | null
          gender_self_description: string | null
          id: string
          nickname: string | null
          onboarding_completed_at: string | null
          onboarding_step: number
          profile_photo_id: string | null
          terms_accepted_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_status?: Database["public"]["Enums"]["account_status"]
          adult_attested_at: string
          avatar?: Json | null
          created_at?: string
          date_of_birth: string
          gender?: Database["public"]["Enums"]["gender"] | null
          gender_self_description?: string | null
          id: string
          nickname?: string | null
          onboarding_completed_at?: string | null
          onboarding_step?: number
          profile_photo_id?: string | null
          terms_accepted_at: string
          updated_at?: string
        }
        Update: {
          account_status?: Database["public"]["Enums"]["account_status"]
          adult_attested_at?: string
          avatar?: Json | null
          created_at?: string
          date_of_birth?: string
          gender?: Database["public"]["Enums"]["gender"] | null
          gender_self_description?: string | null
          id?: string
          nickname?: string | null
          onboarding_completed_at?: string | null
          onboarding_step?: number
          profile_photo_id?: string | null
          terms_accepted_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_profile_photo_id_fkey"
            columns: ["profile_photo_id"]
            isOneToOne: false
            referencedRelation: "profile_photos"
            referencedColumns: ["id"]
          },
        ]
      }
      reactions: {
        Row: {
          created_at: string
          emoji: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reactions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reactions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      regions: {
        Row: {
          boundary: unknown
          code: string
          name: string
          source: string
        }
        ComputedFields: never
        Insert: {
          boundary: unknown
          code: string
          name: string
          source: string
        }
        Update: {
          boundary?: unknown
          code?: string
          name?: string
          source?: string
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          details: string | null
          id: string
          reason: string
          reporter_id: string | null
          resolution_note: string | null
          resolved_at: string | null
          resolved_by: string | null
          snapshot: NonNullable<Json>
          status: Database["public"]["Enums"]["report_status"]
          target_id: string | null
          target_type: string
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: string | null
          id?: string
          reason: string
          reporter_id?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          snapshot?: NonNullable<Json>
          status?: Database["public"]["Enums"]["report_status"]
          target_id?: string | null
          target_type: string
          target_user_id?: string | null
        }
        Update: {
          created_at?: string
          details?: string | null
          id?: string
          reason?: string
          reporter_id?: string | null
          resolution_note?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          snapshot?: NonNullable<Json>
          status?: Database["public"]["Enums"]["report_status"]
          target_id?: string | null
          target_type?: string
          target_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_resolved_by_fkey"
            columns: ["resolved_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      suburb_change_log: {
        Row: {
          changed_at: string
          id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          id?: never
          user_id: string
        }
        Update: {
          changed_at?: string
          id?: never
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "suburb_change_log_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      suburbs: {
        Row: {
          boundary: unknown
          centroid: unknown
          id: number
          name: string
          postcode: string | null
          postcodes: string[]
          region_code: string | null
          sal_code: string
          source: string
          state: string
        }
        ComputedFields: never
        Insert: {
          boundary?: unknown
          centroid: unknown
          id?: number
          name: string
          postcode?: string | null
          postcodes?: string[]
          region_code?: string | null
          sal_code: string
          source?: string
          state: string
        }
        Update: {
          boundary?: unknown
          centroid?: unknown
          id?: number
          name?: string
          postcode?: string | null
          postcodes?: string[]
          region_code?: string | null
          sal_code?: string
          source?: string
          state?: string
        }
        Relationships: [
          {
            foreignKeyName: "suburbs_region_code_fkey"
            columns: ["region_code"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["code"]
          },
        ]
      }
      user_interest_details: {
        Row: {
          details: string
          subcategory_id: number
          updated_at: string
          user_id: string
          visibility: Database["public"]["Enums"]["interest_visibility"]
        }
        ComputedFields: never
        Insert: {
          details: string
          subcategory_id: number
          updated_at?: string
          user_id: string
          visibility?: Database["public"]["Enums"]["interest_visibility"]
        }
        Update: {
          details?: string
          subcategory_id?: number
          updated_at?: string
          user_id?: string
          visibility?: Database["public"]["Enums"]["interest_visibility"]
        }
        Relationships: [
          {
            foreignKeyName: "user_interest_details_subcategory_id_fkey"
            columns: ["subcategory_id"]
            isOneToOne: false
            referencedRelation: "interest_subcategories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_interest_details_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_interests: {
        Row: {
          created_at: string
          intensity: number
          option_id: number
          user_id: string
          visibility: Database["public"]["Enums"]["interest_visibility"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          intensity?: number
          option_id: number
          user_id: string
          visibility?: Database["public"]["Enums"]["interest_visibility"]
        }
        Update: {
          created_at?: string
          intensity?: number
          option_id?: number
          user_id?: string
          visibility?: Database["public"]["Enums"]["interest_visibility"]
        }
        Relationships: [
          {
            foreignKeyName: "user_interests_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "interest_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_interests_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_languages: {
        Row: {
          created_at: string
          language_code: string
          prefers_chatting: boolean
          proficiency: Database["public"]["Enums"]["language_proficiency"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          language_code: string
          prefers_chatting?: boolean
          proficiency: Database["public"]["Enums"]["language_proficiency"]
          user_id: string
        }
        Update: {
          created_at?: string
          language_code?: string
          prefers_chatting?: boolean
          proficiency?: Database["public"]["Enums"]["language_proficiency"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_languages_language_code_fkey"
            columns: ["language_code"]
            isOneToOne: false
            referencedRelation: "languages"
            referencedColumns: ["code"]
          },
          {
            foreignKeyName: "user_languages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_location_preferences: {
        Row: {
          source: Database["public"]["Enums"]["location_source"]
          suburb_id: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          source?: Database["public"]["Enums"]["location_source"]
          suburb_id: number
          updated_at?: string
          user_id: string
        }
        Update: {
          source?: Database["public"]["Enums"]["location_source"]
          suburb_id?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_location_preferences_suburb_id_fkey"
            columns: ["suburb_id"]
            isOneToOne: false
            referencedRelation: "suburbs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_location_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_privacy_settings: {
        Row: {
          discoverable: boolean
          discovery_paused: boolean
          hide_from_local: boolean
          show_area_label: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          discoverable?: boolean
          discovery_paused?: boolean
          hide_from_local?: boolean
          show_area_label?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          discoverable?: boolean
          discovery_paused?: boolean
          hide_from_local?: boolean
          show_area_label?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_privacy_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          granted_at: string
          granted_by: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          granted_at?: string
          granted_by?: string | null
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          granted_at?: string
          granted_by?: string | null
          role?: Database["public"]["Enums"]["app_role"]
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
      _accept_request: { Args: { p_request: string }; Returns: string }
      _discovery_pool: {
        Args: { v: string }
        Returns: {
          age: number
          area_label: string
          candidate_id: string
          chronotype: Database["public"]["Enums"]["chronotype"]
          comm_score: number
          connection_kind: string
          conversation_depth: Database["public"]["Enums"]["conversation_depth"]
          highlights: Json
          intent: Database["public"]["Enums"]["connection_intent"]
          interest_score: number
          lang_score: number
          nickname: string
          planning_style: Database["public"]["Enums"]["planning_style"]
          proximity_tier: number
          score: number
          shared: Json
          shared_count: number
          shared_hidden_count: number
          shared_languages: string[]
          social_energy: Database["public"]["Enums"]["social_energy"]
        }[]
      }
      add_comment: { Args: { p_body: string; p_post: string }; Returns: string }
      add_profile_photo: {
        Args: {
          p_height: number
          p_path: string
          p_visibility: string
          p_width: number
        }
        Returns: string
      }
      admin_activity: {
        Args: Record<PropertyKey, never>
        Returns: {
          at: string
          feature: string
          user_id: string
        }[]
      }
      admin_last_seen: {
        Args: Record<PropertyKey, never>
        Returns: {
          last_seen: string
          user_id: string
        }[]
      }
      admin_members: {
        Args: { p_limit?: number; p_offset?: number; p_search?: string }
        Returns: {
          age: number
          area: string
          connections: number
          email: string
          gender: string
          id: string
          intent: string
          interests: number
          is_admin: boolean
          joined_at: string
          last_seen: string
          messages: number
          nickname: string
          onboarded: boolean
          photos: number
          plans: number
          status: string
          total: number
        }[]
      }
      admin_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_reports: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          details: string
          id: string
          reason: string
          reported: string
          reporter: string
          status: string
          target_type: string
        }[]
      }
      age_in_years: { Args: { dob: string }; Returns: number }
      am_i_plan_crew: { Args: { p_plan: string }; Returns: boolean }
      are_matched: { Args: { a: string; b: string }; Returns: boolean }
      assert_admin: { Args: Record<PropertyKey, never>; Returns: undefined }
      block_user: { Args: { p_user: string }; Returns: undefined }
      can_i_message: { Args: { conv: string }; Returns: boolean }
      can_message: { Args: { conv: string; uid: string }; Returns: boolean }
      can_moderate: { Args: { p_community: string }; Returns: boolean }
      can_view_photo: { Args: { owner: string; vis: string }; Returns: boolean }
      cancel_event: { Args: { p_event: string }; Returns: undefined }
      cancel_plan: { Args: { p_plan: string }; Returns: undefined }
      cancel_rsvp: { Args: { p_event: string }; Returns: undefined }
      community_ban: {
        Args: { p_community: string; p_reason?: string; p_user: string }
        Returns: undefined
      }
      community_feed: {
        Args: { p_before?: string; p_community: string; p_limit?: number }
        Returns: {
          author_label: string
          body: string
          comment_count: number
          created_at: string
          hidden: boolean
          is_anonymous: boolean
          is_mine: boolean
          kind: Database["public"]["Enums"]["post_kind"]
          my_reactions: string[]
          my_vote: string
          poll: Json
          post_id: string
          reactions: Json
        }[]
      }
      complete_onboarding: { Args: Record<PropertyKey, never>; Returns: string }
      conversation_peer: {
        Args: { p_conversation: string }
        Returns: {
          can_message: boolean
          match_kind: string
          nickname: string
          person_id: string
        }[]
      }
      create_event: {
        Args: {
          p_area: string
          p_capacity: number
          p_community: string
          p_description: string
          p_ends: string
          p_starts: string
          p_title: string
        }
        Returns: string
      }
      create_plan: {
        Args: {
          p_area: string
          p_crew_size: number
          p_kind: string
          p_pitch: string
          p_starts: string
          p_tags?: string[]
          p_title: string
        }
        Returns: string
      }
      create_post: {
        Args: {
          p_anonymous: boolean
          p_body: string
          p_community: string
          p_kind: Database["public"]["Enums"]["post_kind"]
          p_poll_options?: string[]
        }
        Returns: string
      }
      delete_my_comment: { Args: { p_comment: string }; Returns: undefined }
      delete_my_post: { Args: { p_post: string }; Returns: undefined }
      delete_profile_photo: { Args: { p_photo: string }; Returns: string }
      discover_candidates: {
        Args: {
          p_category?: string
          p_limit?: number
          p_mode?: string
          p_offset?: number
        }
        Returns: {
          age: number
          area_label: string
          candidate_id: string
          chronotype: Database["public"]["Enums"]["chronotype"]
          connection_kind: string
          conversation_depth: Database["public"]["Enums"]["conversation_depth"]
          highlights: Json
          intent: Database["public"]["Enums"]["connection_intent"]
          nickname: string
          planning_style: Database["public"]["Enums"]["planning_style"]
          proximity_tier: number
          shared: Json
          shared_count: number
          shared_hidden_count: number
          shared_languages: string[]
          social_energy: Database["public"]["Enums"]["social_energy"]
          wavelength: number
        }[]
      }
      faces: {
        Args: { p_ids: string[] }
        Returns: {
          avatar: Json
          person_id: string
          photo_path: string
        }[]
      }
      has_role: {
        Args: { required: Database["public"]["Enums"]["app_role"] }
        Returns: boolean
      }
      import_postcodes: { Args: { features: Json }; Returns: number }
      import_region: {
        Args: { geometry: Json; p_code: string; p_name: string }
        Returns: undefined
      }
      import_suburbs: {
        Args: { features: Json; p_state: string }
        Returns: number
      }
      is_active_member_account: { Args: { uid: string }; Returns: boolean }
      is_blocked_pair: { Args: { a: string; b: string }; Returns: boolean }
      is_community_member: {
        Args: { p_community: string; uid: string }
        Returns: boolean
      }
      is_conversation_member: { Args: { conv: string }; Returns: boolean }
      is_discoverable: { Args: { uid: string }; Returns: boolean }
      is_plan_crew: { Args: { p_plan: string; uid: string }; Returns: boolean }
      join_community: { Args: { p_community: string }; Returns: undefined }
      leave_community: { Args: { p_community: string }; Returns: undefined }
      leave_plan: { Args: { p_plan: string }; Returns: undefined }
      moderate_content: {
        Args: {
          p_hide: boolean
          p_id: string
          p_reason?: string
          p_type: string
        }
        Returns: undefined
      }
      my_connections: {
        Args: Record<PropertyKey, never>
        Returns: {
          connection_type: string
          conversation_id: string
          created_at: string
          kind: string
          last_message: string
          last_message_at: string
          nickname: string
          note: string
          person_id: string
          request_id: string
          unread: number
        }[]
      }
      my_discovery_readiness: {
        Args: Record<PropertyKey, never>
        Returns: {
          discoverable: boolean
          has_location: boolean
          intent: Database["public"]["Enums"]["connection_intent"]
          interest_count: number
          paused: boolean
        }[]
      }
      notify: {
        Args: {
          p_body: string
          p_kind: string
          p_link: string
          p_title: string
          p_user: string
        }
        Returns: undefined
      }
      plan_crew_count: { Args: { p_plan: string }; Returns: number }
      plan_detail: {
        Args: { p_plan: string }
        Returns: {
          area_label: string
          cancelled: boolean
          crew_count: number
          crew_size: number
          host_id: string
          host_nickname: string
          is_host: boolean
          kind: string
          my_status: string
          pitch: string
          plan_id: string
          shared_with_host: number
          starts_at: string
          tags: string[]
          title: string
        }[]
      }
      plan_feed: {
        Args: { p_kind?: string; p_mine?: boolean }
        Returns: {
          area_label: string
          cancelled: boolean
          crew_count: number
          crew_size: number
          host_id: string
          host_nickname: string
          is_host: boolean
          kind: string
          my_status: string
          pitch: string
          plan_id: string
          shared_with_host: number
          starts_at: string
          tags: string[]
          title: string
        }[]
      }
      plan_people: {
        Args: { p_plan: string }
        Returns: {
          is_host: boolean
          nickname: string
          note: string
          requested_at: string
          status: string
          user_id: string
        }[]
      }
      post_comments: {
        Args: { p_post: string }
        Returns: {
          author_label: string
          body: string
          comment_id: string
          created_at: string
          hidden: boolean
          is_mine: boolean
        }[]
      }
      report_content: {
        Args: {
          p_details?: string
          p_reason: string
          p_target_id: string
          p_target_type: string
        }
        Returns: string
      }
      request_to_join_plan: {
        Args: { p_note?: string; p_plan: string }
        Returns: undefined
      }
      respond_connection_request: {
        Args: { p_accept: boolean; p_request: string }
        Returns: string
      }
      respond_to_plan_request: {
        Args: { p_accept: boolean; p_plan: string; p_user: string }
        Returns: undefined
      }
      rsvp_event: {
        Args: {
          p_event: string
          p_status: Database["public"]["Enums"]["rsvp_status"]
        }
        Returns: undefined
      }
      safe_uuid: { Args: { t: string }; Returns: string }
      save_my_avatar: { Args: { p_avatar: Json }; Returns: undefined }
      send_connection_request: {
        Args: { p_kind?: string; p_note?: string; p_recipient: string }
        Returns: string
      }
      send_plan_message: {
        Args: { p_body: string; p_plan: string }
        Returns: string
      }
      set_my_category_interests: {
        Args: {
          choices: Json
          details: Json
          p_category_id: number
          visibility: Json
        }
        Returns: undefined
      }
      set_my_languages: {
        Args: { langs: Json; multilingual: boolean }
        Returns: undefined
      }
      set_profile_photo_visibility: {
        Args: { p_photo: string; p_visibility: string }
        Returns: undefined
      }
      set_profile_picture: { Args: { p_photo: string }; Returns: undefined }
      suggest_suburb: {
        Args: { lat: number; lon: number }
        Returns: {
          id: number
          name: string
          state: string
        }[]
      }
      toggle_reaction: {
        Args: { p_emoji: string; p_post: string }
        Returns: boolean
      }
      unblock_user: { Args: { p_user: string }; Returns: undefined }
      unmatch: { Args: { p_conversation: string }; Returns: undefined }
      upcoming_events: {
        Args: { p_community?: string; p_mine?: boolean }
        Returns: {
          area_label: string
          capacity: number
          community_id: string
          community_name: string
          community_slug: string
          description: string
          ends_at: string
          event_id: string
          going: number
          interested: number
          is_mine: boolean
          my_status: Database["public"]["Enums"]["rsvp_status"]
          starts_at: string
          title: string
        }[]
      }
      valid_message_attachment: {
        Args: { a: Json; conv: string; p_kind: string }
        Returns: boolean
      }
      vote_poll: {
        Args: { p_option: string; p_post: string }
        Returns: undefined
      }
      withdraw_connection_request: {
        Args: { p_request: string }
        Returns: undefined
      }
    }
    Enums: {
      account_status: "active" | "suspended" | "banned"
      app_role: "admin" | "moderator"
      chronotype: "morning" | "night" | "flexible"
      community_kind: "cultural" | "interest" | "local"
      community_role: "member" | "moderator"
      connection_intent: "dating" | "friendship" | "both" | "communities"
      connection_status: "pending" | "accepted" | "declined" | "withdrawn"
      conversation_depth: "deep" | "light" | "both"
      gender: "woman" | "man" | "non_binary" | "other"
      group_size_pref: "one_on_one" | "small_group" | "large_group" | "any"
      interest_visibility: "public" | "matching_only" | "private"
      language_proficiency: "native" | "fluent" | "conversational" | "learning"
      location_source: "manual" | "browser_suggested"
      message_frequency: "often" | "daily" | "relaxed"
      planning_style: "spontaneous" | "organised" | "mix"
      post_kind: "discussion" | "story" | "poll"
      report_status: "open" | "reviewing" | "actioned" | "dismissed"
      rsvp_status: "going" | "interested"
      social_energy: "introvert" | "ambivert" | "extrovert"
      subcategory_kind: "multi" | "single" | "text"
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
      account_status: ["active", "suspended", "banned"],
      app_role: ["admin", "moderator"],
      chronotype: ["morning", "night", "flexible"],
      community_kind: ["cultural", "interest", "local"],
      community_role: ["member", "moderator"],
      connection_intent: ["dating", "friendship", "both", "communities"],
      connection_status: ["pending", "accepted", "declined", "withdrawn"],
      conversation_depth: ["deep", "light", "both"],
      gender: ["woman", "man", "non_binary", "other"],
      group_size_pref: ["one_on_one", "small_group", "large_group", "any"],
      interest_visibility: ["public", "matching_only", "private"],
      language_proficiency: ["native", "fluent", "conversational", "learning"],
      location_source: ["manual", "browser_suggested"],
      message_frequency: ["often", "daily", "relaxed"],
      planning_style: ["spontaneous", "organised", "mix"],
      post_kind: ["discussion", "story", "poll"],
      report_status: ["open", "reviewing", "actioned", "dismissed"],
      rsvp_status: ["going", "interested"],
      social_energy: ["introvert", "ambivert", "extrovert"],
      subcategory_kind: ["multi", "single", "text"],
    },
  },
} as const
