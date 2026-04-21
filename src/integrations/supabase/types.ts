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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      admin_audit_log: {
        Row: {
          action: string
          admin_id: string
          created_at: string
          entity_id: string
          entity_type: string
          id: string
          metadata: Json | null
          reason: string | null
        }
        Insert: {
          action: string
          admin_id: string
          created_at?: string
          entity_id: string
          entity_type: string
          id?: string
          metadata?: Json | null
          reason?: string | null
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string
          entity_id?: string
          entity_type?: string
          id?: string
          metadata?: Json | null
          reason?: string | null
        }
        Relationships: []
      }
      bank_details: {
        Row: {
          account_holder_name: string
          account_number: string | null
          bank_name: string
          branch_name: string | null
          bsb_number: string | null
          country: string
          created_at: string
          iban: string | null
          id: string
          ifsc_code: string | null
          routing_number: string | null
          sort_code: string | null
          swift_code: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          account_holder_name: string
          account_number?: string | null
          bank_name: string
          branch_name?: string | null
          bsb_number?: string | null
          country?: string
          created_at?: string
          iban?: string | null
          id?: string
          ifsc_code?: string | null
          routing_number?: string | null
          sort_code?: string | null
          swift_code?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          account_holder_name?: string
          account_number?: string | null
          bank_name?: string
          branch_name?: string | null
          bsb_number?: string | null
          country?: string
          created_at?: string
          iban?: string | null
          id?: string
          ifsc_code?: string | null
          routing_number?: string | null
          sort_code?: string | null
          swift_code?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      game_rule_templates: {
        Row: {
          created_at: string
          game: string
          id: string
          platform: string
          rules: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          game: string
          id?: string
          platform: string
          rules?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          game?: string
          id?: string
          platform?: string
          rules?: string
          updated_at?: string
        }
        Relationships: []
      }
      match_history: {
        Row: {
          action: string
          created_at: string
          id: string
          match_id: string
          performed_by: string
          proof_image_url: string | null
          score: string | null
          winner_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          id?: string
          match_id: string
          performed_by: string
          proof_image_url?: string | null
          score?: string | null
          winner_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          match_id?: string
          performed_by?: string
          proof_image_url?: string | null
          score?: string | null
          winner_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "match_history_match_id_fkey"
            columns: ["match_id"]
            isOneToOne: false
            referencedRelation: "matches"
            referencedColumns: ["id"]
          },
        ]
      }
      matches: {
        Row: {
          created_at: string
          id: string
          match_number: number | null
          no_show_claimed_at: string | null
          no_show_claimed_by: string | null
          player1_id: string | null
          player1_score: number | null
          player2_id: string | null
          player2_score: number | null
          proof_image_url: string | null
          proof_note: string | null
          proof_reason: string | null
          proof_uploaded_at: string | null
          proof_uploaded_by: string | null
          rejection_reason: string | null
          reminder_sent: boolean
          reviewed_at: string | null
          reviewed_by: string | null
          round: number
          scheduled_at: string | null
          status: Database["public"]["Enums"]["match_status"]
          tournament_id: string
          updated_at: string
          winner_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          match_number?: number | null
          no_show_claimed_at?: string | null
          no_show_claimed_by?: string | null
          player1_id?: string | null
          player1_score?: number | null
          player2_id?: string | null
          player2_score?: number | null
          proof_image_url?: string | null
          proof_note?: string | null
          proof_reason?: string | null
          proof_uploaded_at?: string | null
          proof_uploaded_by?: string | null
          rejection_reason?: string | null
          reminder_sent?: boolean
          reviewed_at?: string | null
          reviewed_by?: string | null
          round: number
          scheduled_at?: string | null
          status?: Database["public"]["Enums"]["match_status"]
          tournament_id: string
          updated_at?: string
          winner_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          match_number?: number | null
          no_show_claimed_at?: string | null
          no_show_claimed_by?: string | null
          player1_id?: string | null
          player1_score?: number | null
          player2_id?: string | null
          player2_score?: number | null
          proof_image_url?: string | null
          proof_note?: string | null
          proof_reason?: string | null
          proof_uploaded_at?: string | null
          proof_uploaded_by?: string | null
          rejection_reason?: string | null
          reminder_sent?: boolean
          reviewed_at?: string | null
          reviewed_by?: string | null
          round?: number
          scheduled_at?: string | null
          status?: Database["public"]["Enums"]["match_status"]
          tournament_id?: string
          updated_at?: string
          winner_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "matches_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          link: string | null
          message: string
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string | null
          message: string
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          link?: string | null
          message?: string
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      participants: {
        Row: {
          checked_in: boolean | null
          created_at: string
          disqualified: boolean
          id: string
          in_game_username: string | null
          seed: number | null
          tournament_id: string
          user_id: string
        }
        Insert: {
          checked_in?: boolean | null
          created_at?: string
          disqualified?: boolean
          id?: string
          in_game_username?: string | null
          seed?: number | null
          tournament_id: string
          user_id: string
        }
        Update: {
          checked_in?: boolean | null
          created_at?: string
          disqualified?: boolean
          id?: string
          in_game_username?: string | null
          seed?: number | null
          tournament_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "participants_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      payout_requests: {
        Row: {
          amount: number
          created_at: string
          id: string
          rejection_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          rejection_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      platform_rules: {
        Row: {
          created_at: string
          id: string
          key: string
          rules: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          key: string
          rules?: string
          title?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          key?: string
          rules?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      player_game_ids: {
        Row: {
          created_at: string
          game: string
          id: string
          in_game_username: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          game: string
          id?: string
          in_game_username: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          game?: string
          id?: string
          in_game_username?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          banned: boolean
          bio: string | null
          created_at: string
          date_of_birth: string | null
          display_name: string | null
          first_name: string | null
          id: string
          last_name: string | null
          region: string | null
          updated_at: string
          user_id: string
          username: string
        }
        Insert: {
          avatar_url?: string | null
          banned?: boolean
          bio?: string | null
          created_at?: string
          date_of_birth?: string | null
          display_name?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          region?: string | null
          updated_at?: string
          user_id: string
          username: string
        }
        Update: {
          avatar_url?: string | null
          banned?: boolean
          bio?: string | null
          created_at?: string
          date_of_birth?: string | null
          display_name?: string | null
          first_name?: string | null
          id?: string
          last_name?: string | null
          region?: string | null
          updated_at?: string
          user_id?: string
          username?: string
        }
        Relationships: []
      }
      shop_items: {
        Row: {
          category: string
          cost_points: number
          created_at: string | null
          description: string | null
          icon_name: string | null
          id: string
          image_urls: string[]
          is_active: boolean | null
          is_featured: boolean
          name: string
          stock: number | null
          updated_at: string
        }
        Insert: {
          category?: string
          cost_points: number
          created_at?: string | null
          description?: string | null
          icon_name?: string | null
          id?: string
          image_urls?: string[]
          is_active?: boolean | null
          is_featured?: boolean
          name: string
          stock?: number | null
          updated_at?: string
        }
        Update: {
          category?: string
          cost_points?: number
          created_at?: string | null
          description?: string | null
          icon_name?: string | null
          id?: string
          image_urls?: string[]
          is_active?: boolean | null
          is_featured?: boolean
          name?: string
          stock?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      shop_redemptions: {
        Row: {
          created_at: string | null
          id: string
          item_id: string
          points_spent: number
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          item_id: string
          points_spent: number
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          item_id?: string
          points_spent?: number
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_redemptions_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "shop_items"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_history: {
        Row: {
          action: string
          created_at: string
          id: string
          metadata: Json | null
          performed_by: string
          tournament_id: string
        }
        Insert: {
          action: string
          created_at?: string
          id?: string
          metadata?: Json | null
          performed_by: string
          tournament_id: string
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          metadata?: Json | null
          performed_by?: string
          tournament_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_history_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournament_payments: {
        Row: {
          amount_aed: number
          completed_at: string | null
          created_at: string
          id: string
          in_game_username: string | null
          status: string
          stripe_session_id: string
          tournament_id: string
          user_id: string
        }
        Insert: {
          amount_aed: number
          completed_at?: string | null
          created_at?: string
          id?: string
          in_game_username?: string | null
          status?: string
          stripe_session_id: string
          tournament_id: string
          user_id: string
        }
        Update: {
          amount_aed?: number
          completed_at?: string | null
          created_at?: string
          id?: string
          in_game_username?: string | null
          status?: string
          stripe_session_id?: string
          tournament_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tournament_payments_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      tournaments: {
        Row: {
          check_in_minutes: number
          cover_crops: Json | null
          cover_image_url: string | null
          created_at: string
          created_by: string
          description: string | null
          entry_fee_aed: number
          entry_fee_points: number
          game: string
          id: string
          match_duration_minutes: number
          max_participants: number | null
          name: string
          platform: string
          points_per_match_win: number
          points_per_tournament_win: number
          prize_1st_aed: number | null
          prize_1st_points: number | null
          prize_2nd_aed: number | null
          prize_2nd_points: number | null
          prize_3rd_aed: number | null
          prize_3rd_points: number | null
          result_submission_minutes: number
          rules: string | null
          start_date: string | null
          status: Database["public"]["Enums"]["tournament_status"]
          tournament_type: Database["public"]["Enums"]["tournament_type"]
          updated_at: string
        }
        Insert: {
          check_in_minutes?: number
          cover_crops?: Json | null
          cover_image_url?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          entry_fee_aed?: number
          entry_fee_points?: number
          game: string
          id?: string
          match_duration_minutes?: number
          max_participants?: number | null
          name: string
          platform?: string
          points_per_match_win?: number
          points_per_tournament_win?: number
          prize_1st_aed?: number | null
          prize_1st_points?: number | null
          prize_2nd_aed?: number | null
          prize_2nd_points?: number | null
          prize_3rd_aed?: number | null
          prize_3rd_points?: number | null
          result_submission_minutes?: number
          rules?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["tournament_status"]
          tournament_type?: Database["public"]["Enums"]["tournament_type"]
          updated_at?: string
        }
        Update: {
          check_in_minutes?: number
          cover_crops?: Json | null
          cover_image_url?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          entry_fee_aed?: number
          entry_fee_points?: number
          game?: string
          id?: string
          match_duration_minutes?: number
          max_participants?: number | null
          name?: string
          platform?: string
          points_per_match_win?: number
          points_per_tournament_win?: number
          prize_1st_aed?: number | null
          prize_1st_points?: number | null
          prize_2nd_aed?: number | null
          prize_2nd_points?: number | null
          prize_3rd_aed?: number | null
          prize_3rd_points?: number | null
          result_submission_minutes?: number
          rules?: string | null
          start_date?: string | null
          status?: Database["public"]["Enums"]["tournament_status"]
          tournament_type?: Database["public"]["Enums"]["tournament_type"]
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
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
      user_tournament_stats: {
        Row: {
          created_at: string
          final_position: number | null
          id: string
          matches_lost: number | null
          matches_played: number | null
          matches_won: number | null
          tournament_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          final_position?: number | null
          id?: string
          matches_lost?: number | null
          matches_played?: number | null
          matches_won?: number | null
          tournament_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          final_position?: number | null
          id?: string
          matches_lost?: number | null
          matches_played?: number | null
          matches_won?: number | null
          tournament_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_tournament_stats_tournament_id_fkey"
            columns: ["tournament_id"]
            isOneToOne: false
            referencedRelation: "tournaments"
            referencedColumns: ["id"]
          },
        ]
      }
      wallet_transactions: {
        Row: {
          amount: number
          created_at: string
          description: string | null
          id: string
          reference_id: string | null
          type: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          description?: string | null
          id?: string
          reference_id?: string | null
          type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          description?: string | null
          id?: string
          reference_id?: string | null
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      wallets: {
        Row: {
          balance: number
          created_at: string
          id: string
          total_claimed: number
          total_earned: number
          updated_at: string
          user_id: string
          xp: number
        }
        Insert: {
          balance?: number
          created_at?: string
          id?: string
          total_claimed?: number
          total_earned?: number
          updated_at?: string
          user_id: string
          xp?: number
        }
        Update: {
          balance?: number
          created_at?: string
          id?: string
          total_claimed?: number
          total_earned?: number
          updated_at?: string
          user_id?: string
          xp?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      award_points: {
        Args: {
          _amount: number
          _description?: string
          _reference_id?: string
          _type: string
          _user_id: string
        }
        Returns: undefined
      }
      award_xp: {
        Args: {
          _amount: number
          _description?: string
          _reference_id?: string
          _type: string
          _user_id: string
        }
        Returns: undefined
      }
      can_view_match_proof: { Args: { object_path: string }; Returns: boolean }
      credit_aed: {
        Args: {
          _amount: number
          _description?: string
          _reference_id?: string
          _type: string
          _user_id: string
        }
        Returns: undefined
      }
      deduct_entry_fee: {
        Args: {
          _amount: number
          _tournament_id: string
          _tournament_name: string
          _user_id: string
        }
        Returns: undefined
      }
      get_leaderboard: {
        Args: { limit_count?: number }
        Returns: {
          user_id: string
          xp: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      notify_all_users: {
        Args: {
          _link?: string
          _message: string
          _title: string
          _type: string
        }
        Returns: undefined
      }
      notify_user: {
        Args: {
          _link?: string
          _message: string
          _title: string
          _type: string
          _user_id: string
        }
        Returns: undefined
      }
      revoke_join_bonus: {
        Args: {
          _entry_fee?: number
          _tournament_id: string
          _tournament_name: string
          _user_id: string
        }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user"
      match_status:
        | "pending"
        | "in_progress"
        | "result_uploaded"
        | "pending_review"
        | "approved"
        | "rejected"
        | "completed"
      tournament_status:
        | "draft"
        | "open"
        | "started"
        | "finalized"
        | "cancelled"
        | "archived"
      tournament_type:
        | "single_elimination"
        | "double_elimination"
        | "round_robin"
        | "swiss"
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
    Enums: {
      app_role: ["admin", "user"],
      match_status: [
        "pending",
        "in_progress",
        "result_uploaded",
        "pending_review",
        "approved",
        "rejected",
        "completed",
      ],
      tournament_status: [
        "draft",
        "open",
        "started",
        "finalized",
        "cancelled",
        "archived",
      ],
      tournament_type: [
        "single_elimination",
        "double_elimination",
        "round_robin",
        "swiss",
      ],
    },
  },
} as const
