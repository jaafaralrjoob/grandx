export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      tournaments: {
        Row: {
          id: number;
          name: string;
          game: string;
          starts_at: string;
          prize_amount: number;
          max_participants: number;
          registered_count: number;
          mode: string;
          category: "فردي" | "فرق";
          status: "التسجيل مفتوح" | "قريبًا" | "جارية الآن";
          art: string;
          mark: string;
        };
        Insert: {
          id?: number;
          name: string;
          game: string;
          starts_at: string;
          prize_amount: number;
          max_participants: number;
          registered_count?: number;
          mode: string;
          category: "فردي" | "فرق";
          status: "التسجيل مفتوح" | "قريبًا" | "جارية الآن";
          art: string;
          mark: string;
        };
        Update: Partial<Database["public"]["Tables"]["tournaments"]["Insert"]>;
        Relationships: [];
      };
      tournament_registrations: {
        Row: {
          id: number;
          tournament_id: number;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: number;
          tournament_id: number;
          user_id: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["tournament_registrations"]["Insert"]>;
        Relationships: [];
      };
      saved_tournaments: {
        Row: {
          tournament_id: number;
          user_id: string;
          created_at: string;
        };
        Insert: {
          tournament_id: number;
          user_id: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["saved_tournaments"]["Insert"]>;
        Relationships: [];
      };
      teams: {
        Row: {
          id: number;
          name: string;
          game: string;
          points: number;
          owner_id: string;
          created_at: string;
        };
        Insert: {
          id?: number;
          name: string;
          game: string;
          points?: number;
          owner_id: string;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["teams"]["Insert"]>;
        Relationships: [];
      };
      profiles: {
        Row: {
          id: string;
          display_name: string;
          username: string;
          city: string;
          favorite_games: string[];
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name?: string;
          username?: string;
          city?: string;
          favorite_games?: string[];
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
      notification_preferences: {
        Row: {
          user_id: string;
          email_enabled: boolean;
          tournament_updates: boolean;
          team_updates: boolean;
          announcements: boolean;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          email_enabled?: boolean;
          tournament_updates?: boolean;
          team_updates?: boolean;
          announcements?: boolean;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["notification_preferences"]["Insert"]>;
        Relationships: [];
      };
      user_roles: {
        Row: {
          user_id: string;
          role: "admin" | "super_admin";
          created_at: string;
        };
        Insert: {
          user_id: string;
          role: "admin" | "super_admin";
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["user_roles"]["Insert"]>;
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: number;
          actor_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          details: Json;
          created_at: string;
        };
        Insert: {
          id?: number;
          actor_id?: string | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          details?: Json;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["audit_logs"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_my_teams: {
        Args: Record<PropertyKey, never>;
        Returns: Array<{
          id: number;
          name: string;
          game: string;
          points: number;
        }>;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
