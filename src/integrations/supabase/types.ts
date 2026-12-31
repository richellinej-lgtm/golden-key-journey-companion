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
      account_deletion_requests: {
        Row: {
          admin_note: string | null
          client_id: string | null
          confirmation_sent_at: string | null
          documents_kept_reason: string | null
          handled_at: string | null
          handled_by: string | null
          id: string
          login_removed_at: string | null
          outcome: string | null
          reason: string | null
          requested_at: string
          status: Database["public"]["Enums"]["deletion_status"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_note?: string | null
          client_id?: string | null
          confirmation_sent_at?: string | null
          documents_kept_reason?: string | null
          handled_at?: string | null
          handled_by?: string | null
          id?: string
          login_removed_at?: string | null
          outcome?: string | null
          reason?: string | null
          requested_at?: string
          status?: Database["public"]["Enums"]["deletion_status"]
          user_id?: string
        }
        Update: {
          admin_note?: string | null
          client_id?: string | null
          confirmation_sent_at?: string | null
          documents_kept_reason?: string | null
          handled_at?: string | null
          handled_by?: string | null
          id?: string
          login_removed_at?: string | null
          outcome?: string | null
          reason?: string | null
          requested_at?: string
          status?: Database["public"]["Enums"]["deletion_status"]
          user_id?: string
        }
        Relationships: []
      }
      client_email_notices: {
        Row: {
          client_id: string | null
          created_at: string
          handled_at: string | null
          handled_by: string | null
          id: string
          kind: string
          outcome: string
          trip_id: string | null
        }
        ComputedFields: never
        Insert: {
          client_id?: string | null
          created_at?: string
          handled_at?: string | null
          handled_by?: string | null
          id?: string
          kind: string
          outcome: string
          trip_id?: string | null
        }
        Update: {
          client_id?: string | null
          created_at?: string
          handled_at?: string | null
          handled_by?: string | null
          id?: string
          kind?: string
          outcome?: string
          trip_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "client_email_notices_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_email_notices_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      client_sync: {
        Row: {
          bumped_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bumped_at?: string
          user_id: string
        }
        Update: {
          bumped_at?: string
          user_id?: string
        }
        Relationships: []
      }
      clients: {
        Row: {
          access_enabled: boolean
          created_at: string
          email: string
          full_name: string
          home_city: string | null
          id: string
          invited_at: string | null
          invited_by: string | null
          notes: string | null
          phone: string | null
          user_id: string | null
          welcome_email_at: string | null
        }
        ComputedFields: never
        Insert: {
          access_enabled?: boolean
          created_at?: string
          email: string
          full_name: string
          home_city?: string | null
          id?: string
          invited_at?: string | null
          invited_by?: string | null
          notes?: string | null
          phone?: string | null
          user_id?: string | null
          welcome_email_at?: string | null
        }
        Update: {
          access_enabled?: boolean
          created_at?: string
          email?: string
          full_name?: string
          home_city?: string | null
          id?: string
          invited_at?: string | null
          invited_by?: string | null
          notes?: string | null
          phone?: string | null
          user_id?: string | null
          welcome_email_at?: string | null
        }
        Relationships: []
      }
      document_address_changes: {
        Row: {
          cause: string
          changed_at: string
          changed_by: string
          document_id: string | null
          id: string
          kind: string
          new_path: string
          old_path: string
          outcome: string
          trip_id: string
        }
        ComputedFields: never
        Insert: {
          cause: string
          changed_at?: string
          changed_by?: string
          document_id?: string | null
          id?: string
          kind?: string
          new_path: string
          old_path: string
          outcome: string
          trip_id: string
        }
        Update: {
          cause?: string
          changed_at?: string
          changed_by?: string
          document_id?: string | null
          id?: string
          kind?: string
          new_path?: string
          old_path?: string
          outcome?: string
          trip_id?: string
        }
        Relationships: []
      }
      experience_requests: {
        Row: {
          created_at: string
          experience_id: string | null
          guests: number | null
          id: string
          notes: string | null
          preferred_date: string | null
          status: Database["public"]["Enums"]["request_status"]
          trip_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          experience_id?: string | null
          guests?: number | null
          id?: string
          notes?: string | null
          preferred_date?: string | null
          status?: Database["public"]["Enums"]["request_status"]
          trip_id?: string | null
          user_id?: string
        }
        Update: {
          created_at?: string
          experience_id?: string | null
          guests?: number | null
          id?: string
          notes?: string | null
          preferred_date?: string | null
          status?: Database["public"]["Enums"]["request_status"]
          trip_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "experience_requests_experience_id_fkey"
            columns: ["experience_id"]
            isOneToOne: false
            referencedRelation: "experiences"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "experience_requests_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      experiences: {
        Row: {
          active: boolean
          category: string
          created_at: string
          currency: string
          description: string | null
          destination: string
          id: string
          image_url: string | null
          price_from: number | null
          title: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          category?: string
          created_at?: string
          currency?: string
          description?: string | null
          destination: string
          id?: string
          image_url?: string | null
          price_from?: number | null
          title: string
        }
        Update: {
          active?: boolean
          category?: string
          created_at?: string
          currency?: string
          description?: string | null
          destination?: string
          id?: string
          image_url?: string | null
          price_from?: number | null
          title?: string
        }
        Relationships: []
      }
      itinerary_items: {
        Row: {
          category: Database["public"]["Enums"]["item_category"]
          confirmation_code: string | null
          created_at: string
          day_date: string | null
          description: string | null
          end_time: string | null
          id: string
          image_url: string | null
          instructions: string | null
          location: string | null
          meeting_point: string | null
          provider: string | null
          sort_order: number
          start_time: string | null
          title: string
          trip_id: string
        }
        ComputedFields: never
        Insert: {
          category?: Database["public"]["Enums"]["item_category"]
          confirmation_code?: string | null
          created_at?: string
          day_date?: string | null
          description?: string | null
          end_time?: string | null
          id?: string
          image_url?: string | null
          instructions?: string | null
          location?: string | null
          meeting_point?: string | null
          provider?: string | null
          sort_order?: number
          start_time?: string | null
          title: string
          trip_id: string
        }
        Update: {
          category?: Database["public"]["Enums"]["item_category"]
          confirmation_code?: string | null
          created_at?: string
          day_date?: string | null
          description?: string | null
          end_time?: string | null
          id?: string
          image_url?: string | null
          instructions?: string | null
          location?: string | null
          meeting_point?: string | null
          provider?: string | null
          sort_order?: number
          start_time?: string | null
          title?: string
          trip_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "itinerary_items_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_receipt_changes: {
        Row: {
          changed_at: string
          changed_by: string | null
          field: string
          id: string
          new_value: string | null
          old_value: string | null
          receipt_id: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          changed_by?: string | null
          field: string
          id?: string
          new_value?: string | null
          old_value?: string | null
          receipt_id: string
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          field?: string
          id?: string
          new_value?: string | null
          old_value?: string | null
          receipt_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_receipt_changes_receipt_id_fkey"
            columns: ["receipt_id"]
            isOneToOne: false
            referencedRelation: "payment_receipts"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_receipts: {
        Row: {
          amount: number
          id: string
          note: string | null
          payment_id: string
          received_on: string
          reference: string | null
          verified_at: string
          verified_by: string | null
          void_detail: string | null
          void_reason: string | null
          void_reason_at: string | null
          void_reason_by: string | null
          voided_at: string | null
          voided_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          id?: string
          note?: string | null
          payment_id: string
          received_on?: string
          reference?: string | null
          verified_at?: string
          verified_by?: string | null
          void_detail?: string | null
          void_reason?: string | null
          void_reason_at?: string | null
          void_reason_by?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          amount?: number
          id?: string
          note?: string | null
          payment_id?: string
          received_on?: string
          reference?: string | null
          verified_at?: string
          verified_by?: string | null
          void_detail?: string | null
          void_reason?: string | null
          void_reason_at?: string | null
          void_reason_by?: string | null
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payment_receipts_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          amount_paid: number
          cancelled_at: string | null
          cancelled_by: string | null
          client_id: string | null
          created_at: string
          currency: string
          description: string
          due_date: string | null
          id: string
          payment_link: string | null
          status: Database["public"]["Enums"]["payment_status"]
          trip_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          amount_paid?: number
          cancelled_at?: string | null
          cancelled_by?: string | null
          client_id?: string | null
          created_at?: string
          currency?: string
          description: string
          due_date?: string | null
          id?: string
          payment_link?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          trip_id: string
        }
        Update: {
          amount?: number
          amount_paid?: number
          cancelled_at?: string | null
          cancelled_by?: string | null
          client_id?: string | null
          created_at?: string
          currency?: string
          description?: string
          due_date?: string | null
          id?: string
          payment_link?: string | null
          status?: Database["public"]["Enums"]["payment_status"]
          trip_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      request_acknowledgements: {
        Row: {
          claimed_at: string | null
          created_at: string
          request_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string | null
          created_at?: string
          request_id: string
          token?: string
        }
        Update: {
          claimed_at?: string | null
          created_at?: string
          request_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "request_acknowledgements_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: true
            referencedRelation: "experience_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      timed_email_markers: {
        Row: {
          claimed_at: string
          client_id: string
          due_on: string
          kind: string
          outcome: string | null
          trip_id: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string
          client_id: string
          due_on: string
          kind: string
          outcome?: string | null
          trip_id: string
        }
        Update: {
          claimed_at?: string
          client_id?: string
          due_on?: string
          kind?: string
          outcome?: string | null
          trip_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "timed_email_markers_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "timed_email_markers_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_clients: {
        Row: {
          access_changed_at: string | null
          access_changed_by: string | null
          access_email_at: string | null
          access_status: Database["public"]["Enums"]["trip_access"]
          client_id: string
          synced_at: string
          trip_id: string
        }
        ComputedFields: never
        Insert: {
          access_changed_at?: string | null
          access_changed_by?: string | null
          access_email_at?: string | null
          access_status?: Database["public"]["Enums"]["trip_access"]
          client_id: string
          synced_at?: string
          trip_id: string
        }
        Update: {
          access_changed_at?: string | null
          access_changed_by?: string | null
          access_email_at?: string | null
          access_status?: Database["public"]["Enums"]["trip_access"]
          client_id?: string
          synced_at?: string
          trip_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trip_clients_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "trip_clients_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_documents: {
        Row: {
          created_at: string
          id: string
          kind: string
          storage_path: string
          title: string
          trip_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          storage_path: string
          title: string
          trip_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          storage_path?: string
          title?: string
          trip_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trip_documents_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_email_state: {
        Row: {
          itinerary_notified_at: string | null
          trip_id: string
        }
        ComputedFields: never
        Insert: {
          itinerary_notified_at?: string | null
          trip_id: string
        }
        Update: {
          itinerary_notified_at?: string | null
          trip_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trip_email_state_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: true
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      trips: {
        Row: {
          concierge_name: string | null
          concierge_whatsapp: string | null
          country: string | null
          cover_image_url: string | null
          created_at: string
          destination: string
          end_date: string | null
          id: string
          is_template: boolean
          is_test: boolean
          itinerary_notified_at: string | null
          start_date: string | null
          status: Database["public"]["Enums"]["trip_status"]
          summary: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          concierge_name?: string | null
          concierge_whatsapp?: string | null
          country?: string | null
          cover_image_url?: string | null
          created_at?: string
          destination: string
          end_date?: string | null
          id?: string
          is_template?: boolean
          is_test?: boolean
          itinerary_notified_at?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["trip_status"]
          summary?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          concierge_name?: string | null
          concierge_whatsapp?: string | null
          country?: string | null
          cover_image_url?: string | null
          created_at?: string
          destination?: string
          end_date?: string | null
          id?: string
          is_template?: boolean
          is_test?: boolean
          itinerary_notified_at?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["trip_status"]
          summary?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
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
      applicable_payments: {
        Args: { _client_id: string; _trip_id: string }
        Returns: {
          amount: number
          amount_paid: number
          cancelled_at: string | null
          cancelled_by: string | null
          client_id: string | null
          created_at: string
          currency: string
          description: string
          due_date: string | null
          id: string
          payment_link: string | null
          status: Database["public"]["Enums"]["payment_status"]
          trip_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "payments"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      assignment_visible: {
        Args: { _client_id: string; _trip_id: string }
        Returns: boolean
      }
      can_read_trip_file: { Args: { _name: string }; Returns: boolean }
      can_view_trip: { Args: { _trip_id: string }; Returns: boolean }
      complete_account_deletion: {
        Args: {
          _delete_documents: boolean
          _keep_reason?: string
          _request_id: string
        }
        Returns: Json
      }
      deposit_met: {
        Args: { _client_id: string; _trip_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      my_locked_trips: {
        Args: Record<PropertyKey, never>
        Returns: {
          amount_due: number
          amount_verified: number
          currency: string
          deposit_needed: number
          destination: string
          end_date: string
          payment_link: string
          start_date: string
          title: string
          trip_id: string
        }[]
      }
      repoint_trip_photo: {
        Args: { _new: string; _old: string }
        Returns: number
      }
      signin_proves_email: {
        Args: { _app_meta: Json; _user_id: string }
        Returns: boolean
      }
      withdraw_my_deletion_request: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "client"
      deletion_status: "pending" | "withdrawn" | "declined" | "completed"
      item_category:
        | "flight"
        | "accommodation"
        | "excursion"
        | "transfer"
        | "car_rental"
        | "chauffeur"
        | "dining"
        | "other"
      payment_status: "pending" | "partial" | "paid" | "overdue"
      request_status: "new" | "in_progress" | "confirmed" | "declined"
      trip_access: "auto" | "granted" | "revoked"
      trip_status: "draft" | "published" | "archived"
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
      app_role: ["admin", "client"],
      deletion_status: ["pending", "withdrawn", "declined", "completed"],
      item_category: [
        "flight",
        "accommodation",
        "excursion",
        "transfer",
        "car_rental",
        "chauffeur",
        "dining",
        "other",
      ],
      payment_status: ["pending", "partial", "paid", "overdue"],
      request_status: ["new", "in_progress", "confirmed", "declined"],
      trip_access: ["auto", "granted", "revoked"],
      trip_status: ["draft", "published", "archived"],
    },
  },
} as const
