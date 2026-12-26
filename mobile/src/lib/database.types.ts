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
      clients: {
        Row: {
          created_at: string
          email: string
          full_name: string
          home_city: string | null
          id: string
          invited_at: string | null
          notes: string | null
          phone: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          full_name: string
          home_city?: string | null
          id?: string
          invited_at?: string | null
          notes?: string | null
          phone?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          home_city?: string | null
          id?: string
          invited_at?: string | null
          notes?: string | null
          phone?: string | null
          user_id?: string | null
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
      payments: {
        Row: {
          amount: number
          amount_paid: number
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
            foreignKeyName: "payments_trip_id_fkey"
            columns: ["trip_id"]
            isOneToOne: false
            referencedRelation: "trips"
            referencedColumns: ["id"]
          },
        ]
      }
      trip_clients: {
        Row: {
          client_id: string
          trip_id: string
        }
        ComputedFields: never
        Insert: {
          client_id: string
          trip_id: string
        }
        Update: {
          client_id?: string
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
      can_view_trip: { Args: { _trip_id: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "client"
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
      trip_status: ["draft", "published", "archived"],
    },
  },
} as const
