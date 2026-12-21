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
      articles: {
        Row: {
          body: string
          cover_url: string
          created_at: string
          excerpt: string
          id: string
          meta_description: string
          meta_title: string
          published: boolean
          published_at: string | null
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          cover_url?: string
          created_at?: string
          excerpt?: string
          id?: string
          meta_description?: string
          meta_title?: string
          published?: boolean
          published_at?: string | null
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          cover_url?: string
          created_at?: string
          excerpt?: string
          id?: string
          meta_description?: string
          meta_title?: string
          published?: boolean
          published_at?: string | null
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          role: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          role: string
          session_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          role?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "chat_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_sessions: {
        Row: {
          created_at: string
          id: string
          last_message: string
          last_message_at: string
          page: string
          status: string
          token: string
          visitor_email: string
          visitor_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_message?: string
          last_message_at?: string
          page?: string
          status?: string
          token: string
          visitor_email?: string
          visitor_name?: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message?: string
          last_message_at?: string
          page?: string
          status?: string
          token?: string
          visitor_email?: string
          visitor_name?: string
        }
        Relationships: []
      }
      clients: {
        Row: {
          city: string
          created_at: string
          email: string
          id: string
          inverter: string
          name: string
          notes: string
          partner_id: string | null
          phone: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          city?: string
          created_at?: string
          email: string
          id?: string
          inverter?: string
          name: string
          notes?: string
          partner_id?: string | null
          phone?: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          city?: string
          created_at?: string
          email?: string
          id?: string
          inverter?: string
          name?: string
          notes?: string
          partner_id?: string | null
          phone?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clients_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      inquiries: {
        Row: {
          city: string
          created_at: string
          email: string
          id: string
          message: string
          name: string
          notes: string
          page: string
          phone: string
          power: string
          service: string
          status: string
        }
        ComputedFields: never
        Insert: {
          city?: string
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          notes?: string
          page?: string
          phone?: string
          power?: string
          service?: string
          status?: string
        }
        Update: {
          city?: string
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          notes?: string
          page?: string
          phone?: string
          power?: string
          service?: string
          status?: string
        }
        Relationships: []
      }
      inverter_connections: {
        Row: {
          encrypted_credentials: string
          updated_at: string
          vendor: string
        }
        ComputedFields: never
        Insert: {
          encrypted_credentials: string
          updated_at?: string
          vendor: string
        }
        Update: {
          encrypted_credentials?: string
          updated_at?: string
          vendor?: string
        }
        Relationships: []
      }
      page_views: {
        Row: {
          created_at: string
          device: string
          id: number
          path: string
          referrer: string
          visitor_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device?: string
          id?: never
          path: string
          referrer?: string
          visitor_id?: string
        }
        Update: {
          created_at?: string
          device?: string
          id?: never
          path?: string
          referrer?: string
          visitor_id?: string
        }
        Relationships: []
      }
      partner_clients: {
        Row: {
          address: string
          city: string
          client_id: string | null
          created_at: string
          email: string
          id: string
          installed_on: string | null
          inverter: string
          logger_id: string
          name: string
          notes: string
          origin: string
          partner_id: string
          phone: string
          plan_id: string | null
          plan_name: string
          power: string
          serial_no: string
          status: string
          warranty_until: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string
          city?: string
          client_id?: string | null
          created_at?: string
          email?: string
          id?: string
          installed_on?: string | null
          inverter?: string
          logger_id?: string
          name: string
          notes?: string
          origin?: string
          partner_id: string
          phone?: string
          plan_id?: string | null
          plan_name?: string
          power?: string
          serial_no?: string
          status?: string
          warranty_until?: string | null
        }
        Update: {
          address?: string
          city?: string
          client_id?: string | null
          created_at?: string
          email?: string
          id?: string
          installed_on?: string | null
          inverter?: string
          logger_id?: string
          name?: string
          notes?: string
          origin?: string
          partner_id?: string
          phone?: string
          plan_id?: string | null
          plan_name?: string
          power?: string
          serial_no?: string
          status?: string
          warranty_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_clients_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: true
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_clients_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_clients_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_service_requests: {
        Row: {
          client_id: string | null
          created_at: string
          description: string
          id: string
          invoice_amount: number | null
          invoice_number: string
          kind: string
          partner_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          description: string
          id?: string
          invoice_amount?: number | null
          invoice_number?: string
          kind?: string
          partner_id: string
          status?: string
        }
        Update: {
          client_id?: string | null
          created_at?: string
          description?: string
          id?: string
          invoice_amount?: number | null
          invoice_number?: string
          kind?: string
          partner_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_service_requests_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "partner_clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_service_requests_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      partners: {
        Row: {
          accounting_email: string
          address: string
          city: string
          company: string
          company_code: string
          contact_name: string
          created_at: string
          email: string
          id: string
          notes: string
          phone: string
          status: string
          user_id: string | null
          vat_code: string
        }
        ComputedFields: never
        Insert: {
          accounting_email?: string
          address?: string
          city?: string
          company?: string
          company_code?: string
          contact_name?: string
          created_at?: string
          email?: string
          id?: string
          notes?: string
          phone?: string
          status?: string
          user_id?: string | null
          vat_code?: string
        }
        Update: {
          accounting_email?: string
          address?: string
          city?: string
          company?: string
          company_code?: string
          contact_name?: string
          created_at?: string
          email?: string
          id?: string
          notes?: string
          phone?: string
          status?: string
          user_id?: string | null
          vat_code?: string
        }
        Relationships: []
      }
      plan_orders: {
        Row: {
          admin_notes: string
          city: string
          client_id: string | null
          created_at: string
          email: string
          id: string
          installer: string
          inverter: string
          name: string
          order_no: string
          phone: string
          plan_id: string | null
          plan_name: string
          price_label: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string
          city: string
          client_id?: string | null
          created_at?: string
          email: string
          id?: string
          installer?: string
          inverter?: string
          name: string
          order_no: string
          phone: string
          plan_id?: string | null
          plan_name: string
          price_label?: string
          status?: string
          updated_at?: string
        }
        Update: {
          admin_notes?: string
          city?: string
          client_id?: string | null
          created_at?: string
          email?: string
          id?: string
          installer?: string
          inverter?: string
          name?: string
          order_no?: string
          phone?: string
          plan_id?: string | null
          plan_name?: string
          price_label?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_orders_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plan_orders_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      plans: {
        Row: {
          activation_fee: number
          active: boolean
          benefit: string
          features: string[]
          id: string
          name: string
          old_price: number | null
          period_label: string
          price: number
          promo: string
          recommended: boolean
          slug: string
          sort_order: number
          tagline: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activation_fee?: number
          active?: boolean
          benefit?: string
          features?: string[]
          id?: string
          name: string
          old_price?: number | null
          period_label?: string
          price?: number
          promo?: string
          recommended?: boolean
          slug: string
          sort_order?: number
          tagline?: string
          updated_at?: string
        }
        Update: {
          activation_fee?: number
          active?: boolean
          benefit?: string
          features?: string[]
          id?: string
          name?: string
          old_price?: number | null
          period_label?: string
          price?: number
          promo?: string
          recommended?: boolean
          slug?: string
          sort_order?: number
          tagline?: string
          updated_at?: string
        }
        Relationships: []
      }
      plant_alarms: {
        Row: {
          code: string
          created_at: string
          description: string
          id: string
          plant_id: string
          resolved_at: string | null
          severity: string
          started_at: string
          status: string
          title: string
        }
        ComputedFields: never
        Insert: {
          code?: string
          created_at?: string
          description?: string
          id?: string
          plant_id: string
          resolved_at?: string | null
          severity?: string
          started_at?: string
          status?: string
          title: string
        }
        Update: {
          code?: string
          created_at?: string
          description?: string
          id?: string
          plant_id?: string
          resolved_at?: string | null
          severity?: string
          started_at?: string
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "plant_alarms_plant_id_fkey"
            columns: ["plant_id"]
            isOneToOne: false
            referencedRelation: "plants"
            referencedColumns: ["id"]
          },
        ]
      }
      plant_daily: {
        Row: {
          day: string
          energy_kwh: number
          peak_kw: number | null
          plant_id: string
        }
        ComputedFields: never
        Insert: {
          day: string
          energy_kwh?: number
          peak_kw?: number | null
          plant_id: string
        }
        Update: {
          day?: string
          energy_kwh?: number
          peak_kw?: number | null
          plant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plant_daily_plant_id_fkey"
            columns: ["plant_id"]
            isOneToOne: false
            referencedRelation: "plants"
            referencedColumns: ["id"]
          },
        ]
      }
      plants: {
        Row: {
          address: string
          capacity_kw: number
          city: string
          client_id: string | null
          created_at: string
          current_power_kw: number | null
          energy_month_kwh: number | null
          energy_today_kwh: number | null
          energy_total_kwh: number | null
          external_id: string
          id: string
          inverter_model: string
          last_seen_at: string | null
          name: string
          serial_no: string
          status: string
          updated_at: string
          vendor: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          capacity_kw?: number
          city?: string
          client_id?: string | null
          created_at?: string
          current_power_kw?: number | null
          energy_month_kwh?: number | null
          energy_today_kwh?: number | null
          energy_total_kwh?: number | null
          external_id?: string
          id?: string
          inverter_model?: string
          last_seen_at?: string | null
          name: string
          serial_no?: string
          status?: string
          updated_at?: string
          vendor?: string
        }
        Update: {
          address?: string
          capacity_kw?: number
          city?: string
          client_id?: string | null
          created_at?: string
          current_power_kw?: number | null
          energy_month_kwh?: number | null
          energy_today_kwh?: number | null
          energy_total_kwh?: number | null
          external_id?: string
          id?: string
          inverter_model?: string
          last_seen_at?: string | null
          name?: string
          serial_no?: string
          status?: string
          updated_at?: string
          vendor?: string
        }
        Relationships: [
          {
            foreignKeyName: "plants_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_exists: { Args: Record<PropertyKey, never>; Returns: boolean }
      client_portal_profile: { Args: Record<PropertyKey, never>; Returns: Json }
      client_request_help: {
        Args: { _message: string; _plant_id: string }
        Returns: string
      }
      has_any_role: {
        Args: {
          _roles: Database["public"]["Enums"]["app_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      my_active_partner_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      my_client_id: { Args: Record<PropertyKey, never>; Returns: string }
      update_my_partner_details: {
        Args: {
          p_city: string
          p_company: string
          p_company_code: string
          p_contact_name: string
          p_email: string
          p_phone: string
        }
        Returns: string
      }
      update_my_partner_details_v2: {
        Args: {
          p_accounting_email: string
          p_address: string
          p_city: string
          p_company: string
          p_company_code: string
          p_contact_name: string
          p_email: string
          p_phone: string
          p_vat_code: string
        }
        Returns: string
      }
      update_my_partner_work: {
        Args: {
          p_id: string
          p_invoice_amount?: number
          p_invoice_number: string
          p_status: string
        }
        Returns: string
      }
    }
    Enums: {
      app_role: "admin" | "manager" | "editor" | "partner"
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
      app_role: ["admin", "manager", "editor", "partner"],
    },
  },
} as const
