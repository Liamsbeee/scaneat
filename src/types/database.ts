export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      daily_metrics: {
        Row: {
          avg_ticket: number
          created_at: string
          date: string
          id: string
          order_count: number
          restaurant_id: string
          revenue: number
          top_items: Json
          updated_at: string
        }
        Insert: {
          avg_ticket?: number
          created_at?: string
          date: string
          id?: string
          order_count?: number
          restaurant_id: string
          revenue?: number
          top_items?: Json
          updated_at?: string
        }
        Update: {
          avg_ticket?: number
          created_at?: string
          date?: string
          id?: string
          order_count?: number
          restaurant_id?: string
          revenue?: number
          top_items?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_metrics_restaurant_id_fkey"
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
          display_order: number
          id: string
          is_active: boolean
          name: Json
          restaurant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name?: Json
          restaurant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_order?: number
          id?: string
          is_active?: boolean
          name?: Json
          restaurant_id?: string
          updated_at?: string
        }
        Relationships: [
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
          category_id: string | null
          created_at: string
          description: Json
          display_order: number
          id: string
          image_source: string
          image_url: string | null
          is_available: boolean
          name: Json
          price: number
          restaurant_id: string
          updated_at: string
          video_url: string | null
        }
        Insert: {
          category_id?: string | null
          created_at?: string
          description?: Json
          display_order?: number
          id?: string
          image_source?: string
          image_url?: string | null
          is_available?: boolean
          name?: Json
          price: number
          restaurant_id: string
          updated_at?: string
          video_url?: string | null
        }
        Update: {
          category_id?: string | null
          created_at?: string
          description?: Json
          display_order?: number
          id?: string
          image_source?: string
          image_url?: string | null
          is_available?: boolean
          name?: Json
          price?: number
          restaurant_id?: string
          updated_at?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "menu_categories"
            referencedColumns: ["id"]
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
      order_items: {
        Row: {
          id: string
          menu_item_id: string | null
          name: Json
          note: string | null
          order_id: string
          price: number
          quantity: number
        }
        Insert: {
          id?: string
          menu_item_id?: string | null
          name?: Json
          note?: string | null
          order_id: string
          price: number
          quantity?: number
        }
        Update: {
          id?: string
          menu_item_id?: string | null
          name?: Json
          note?: string | null
          order_id?: string
          price?: number
          quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          acknowledged_at: string | null
          cancelled_at: string | null
          created_at: string
          customer_note: string | null
          id: string
          order_number: number
          ready_at: string | null
          restaurant_id: string
          served_at: string | null
          status: string
          table_id: string
          total_amount: number
        }
        Insert: {
          acknowledged_at?: string | null
          cancelled_at?: string | null
          created_at?: string
          customer_note?: string | null
          id?: string
          order_number: number
          ready_at?: string | null
          restaurant_id: string
          served_at?: string | null
          status?: string
          table_id: string
          total_amount?: number
        }
        Update: {
          acknowledged_at?: string | null
          cancelled_at?: string | null
          created_at?: string
          customer_note?: string | null
          id?: string
          order_number?: number
          ready_at?: string | null
          restaurant_id?: string
          served_at?: string | null
          status?: string
          table_id?: string
          total_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "orders_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "tables"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_admins: {
        Row: {
          created_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      print_bridge_pairings: {
        Row: {
          code: string
          consumed_at: string | null
          consumed_bridge_id: string | null
          created_at: string
          created_by: string
          expires_at: string
          failed_attempts: number
          locked: boolean
          name: string
          restaurant_id: string
          role: string
        }
        Insert: {
          code: string
          consumed_at?: string | null
          consumed_bridge_id?: string | null
          created_at?: string
          created_by: string
          expires_at: string
          failed_attempts?: number
          locked?: boolean
          name?: string
          restaurant_id: string
          role?: string
        }
        Update: {
          code?: string
          consumed_at?: string | null
          consumed_bridge_id?: string | null
          created_at?: string
          created_by?: string
          expires_at?: string
          failed_attempts?: number
          locked?: boolean
          name?: string
          restaurant_id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "print_bridge_pairings_consumed_bridge_id_fkey"
            columns: ["consumed_bridge_id"]
            isOneToOne: false
            referencedRelation: "print_bridges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "print_bridge_pairings_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      print_bridges: {
        Row: {
          app_version: string | null
          created_at: string
          id: string
          last_printed_at: string | null
          last_printed_order_id: string | null
          last_seen_at: string | null
          machine_name: string | null
          name: string
          os_version: string | null
          prints_30d: number
          prints_total: number
          recent_logs_json: Json
          restaurant_id: string
          role: string
          settings_json: Json
          status: string
          token_hash: string
          token_prefix: string
          updated_at: string
        }
        Insert: {
          app_version?: string | null
          created_at?: string
          id?: string
          last_printed_at?: string | null
          last_printed_order_id?: string | null
          last_seen_at?: string | null
          machine_name?: string | null
          name: string
          os_version?: string | null
          prints_30d?: number
          prints_total?: number
          recent_logs_json?: Json
          restaurant_id: string
          role?: string
          settings_json?: Json
          status?: string
          token_hash: string
          token_prefix: string
          updated_at?: string
        }
        Update: {
          app_version?: string | null
          created_at?: string
          id?: string
          last_printed_at?: string | null
          last_printed_order_id?: string | null
          last_seen_at?: string | null
          machine_name?: string | null
          name?: string
          os_version?: string | null
          prints_30d?: number
          prints_total?: number
          recent_logs_json?: Json
          restaurant_id?: string
          role?: string
          settings_json?: Json
          status?: string
          token_hash?: string
          token_prefix?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "print_bridges_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth_key: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          restaurant_id: string
          role: string
          user_id: string
        }
        Insert: {
          auth_key: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          restaurant_id: string
          role?: string
          user_id: string
        }
        Update: {
          auth_key?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          restaurant_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_invites: {
        Row: {
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          restaurant_id: string
          role: string
        }
        Insert: {
          created_at?: string
          email: string
          expires_at?: string
          id?: string
          invited_by: string
          restaurant_id: string
          role: string
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          restaurant_id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_invites_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurant_members: {
        Row: {
          created_at: string
          id: string
          invited_at: string | null
          invited_email: string | null
          joined_at: string
          restaurant_id: string
          role: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          invited_at?: string | null
          invited_email?: string | null
          joined_at?: string
          restaurant_id: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          invited_at?: string | null
          invited_email?: string | null
          joined_at?: string
          restaurant_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurant_members_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurants: {
        Row: {
          auto_send_to_kitchen: boolean
          created_at: string
          currency: string
          default_locale: string
          id: string
          is_active: boolean
          is_paused: boolean
          logo_url: string | null
          name: string
          owner_id: string
          service_hours_json: Json | null
          slug: string | null
          subscription_expires_at: string | null
          subscription_plan_id: string | null
          subscription_status: string
          subscription_tier: string
          theme_accent: string | null
          timezone: string
          updated_at: string
        }
        Insert: {
          auto_send_to_kitchen?: boolean
          created_at?: string
          currency?: string
          default_locale?: string
          id?: string
          is_active?: boolean
          is_paused?: boolean
          logo_url?: string | null
          name: string
          owner_id: string
          service_hours_json?: Json | null
          slug?: string | null
          subscription_expires_at?: string | null
          subscription_plan_id?: string | null
          subscription_status?: string
          subscription_tier?: string
          theme_accent?: string | null
          timezone?: string
          updated_at?: string
        }
        Update: {
          auto_send_to_kitchen?: boolean
          created_at?: string
          currency?: string
          default_locale?: string
          id?: string
          is_active?: boolean
          is_paused?: boolean
          logo_url?: string | null
          name?: string
          owner_id?: string
          service_hours_json?: Json | null
          slug?: string | null
          subscription_expires_at?: string | null
          subscription_plan_id?: string | null
          subscription_status?: string
          subscription_tier?: string
          theme_accent?: string | null
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "restaurants_subscription_plan_id_fkey"
            columns: ["subscription_plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      service_requests: {
        Row: {
          acknowledged_at: string | null
          created_at: string
          id: string
          note: string | null
          resolved_at: string | null
          restaurant_id: string
          status: string
          table_id: string
          type: string
        }
        Insert: {
          acknowledged_at?: string | null
          created_at?: string
          id?: string
          note?: string | null
          resolved_at?: string | null
          restaurant_id: string
          status?: string
          table_id: string
          type: string
        }
        Update: {
          acknowledged_at?: string | null
          created_at?: string
          id?: string
          note?: string | null
          resolved_at?: string | null
          restaurant_id?: string
          status?: string
          table_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_requests_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "tables"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_plans: {
        Row: {
          created_at: string
          features: Json
          id: string
          is_active: boolean
          max_menu_items: number
          max_tables: number
          monthly_price_mad: number
          name: string
          slug: string
          yearly_price_mad: number
        }
        Insert: {
          created_at?: string
          features?: Json
          id?: string
          is_active?: boolean
          max_menu_items: number
          max_tables: number
          monthly_price_mad?: number
          name: string
          slug: string
          yearly_price_mad?: number
        }
        Update: {
          created_at?: string
          features?: Json
          id?: string
          is_active?: boolean
          max_menu_items?: number
          max_tables?: number
          monthly_price_mad?: number
          name?: string
          slug?: string
          yearly_price_mad?: number
        }
        Relationships: []
      }
      tables: {
        Row: {
          created_at: string
          current_status: string
          id: string
          is_active: boolean
          label: string | null
          qr_token: string
          restaurant_id: string
          table_number: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          current_status?: string
          id?: string
          is_active?: boolean
          label?: string | null
          qr_token?: string
          restaurant_id: string
          table_number: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_status?: string
          id?: string
          is_active?: boolean
          label?: string | null
          qr_token?: string
          restaurant_id?: string
          table_number?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tables_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      create_order: {
        Args: { p_items: Json; p_note?: string; p_qr_token: string }
        Returns: Json
      }
      create_print_bridge_pairing: {
        Args: { p_name?: string; p_restaurant_id: string; p_role?: string }
        Returns: string
      }
      create_service_request: {
        Args: { p_note?: string; p_qr_token: string; p_type: string }
        Returns: Json
      }
      get_member_emails: {
        Args: { p_restaurant_id: string }
        Returns: {
          email: string
          joined_at: string
          member_id: string
          role: string
          user_id: string
        }[]
      }
      get_menu_by_qr_token: { Args: { p_qr_token: string }; Returns: Json }
      get_my_restaurant_ids: { Args: never; Returns: string[] }
      get_order_status: {
        Args: { p_order_id: string; p_qr_token: string }
        Returns: Json
      }
      get_restaurant_analytics: {
        Args: { p_days?: number; p_restaurant_id: string }
        Returns: Json
      }
      get_restaurant_open_status: {
        Args: { p_qr_token: string }
        Returns: Json
      }
      is_platform_admin: { Args: never; Returns: boolean }
      is_restaurant_owner: {
        Args: { p_restaurant_id: string }
        Returns: boolean
      }
      next_order_number: { Args: { p_restaurant_id: string }; Returns: number }
      update_order_status: {
        Args: { p_new_status: string; p_order_id: string }
        Returns: {
          acknowledged_at: string | null
          cancelled_at: string | null
          created_at: string
          customer_note: string | null
          id: string
          order_number: number
          ready_at: string | null
          restaurant_id: string
          served_at: string | null
          status: string
          table_id: string
          total_amount: number
        }
      }
      update_service_request_status: {
        Args: { p_new_status: string; p_request_id: string }
        Returns: {
          acknowledged_at: string | null
          created_at: string
          id: string
          note: string | null
          resolved_at: string | null
          restaurant_id: string
          status: string
          table_id: string
          type: string
        }
      }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
