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
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
