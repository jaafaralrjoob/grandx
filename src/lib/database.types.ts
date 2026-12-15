export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type TournamentStatus =
  | "التسجيل مفتوح"
  | "قريبًا"
  | "جارية الآن"
  | "التسجيل مغلق"
  | "مكتملة"
  | "ملغاة"
  | "مسودة";
export type RegistrationStatus = "pending" | "approved" | "rejected" | "waitlisted";
export type TeamStatus = "active" | "pending_review" | "suspended" | "deleted";
type TableDefinition<Row, Insert> = {
  Row: Row;
  Insert: Insert;
  Update: Partial<Insert>;
  Relationships: [];
};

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
          status: TournamentStatus;
          art: string;
          mark: string;
          slug: string;
          description: string;
          image_url: string | null;
          organizer_id: string | null;
          sponsor_name: string | null;
          end_at: string | null;
          registration_deadline: string | null;
          city: string;
          location: string;
          prize_description: string;
          is_featured: boolean;
          is_published: boolean;
          updated_at: string;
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
          status: TournamentStatus;
          art: string;
          mark: string;
          slug?: string;
          description?: string;
          image_url?: string | null;
          organizer_id?: string | null;
          sponsor_name?: string | null;
          end_at?: string | null;
          registration_deadline?: string | null;
          city?: string;
          location?: string;
          prize_description?: string;
          is_featured?: boolean;
          is_published?: boolean;
          updated_at?: string;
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
          registration_type: "individual" | "team";
          team_id: number | null;
          status: RegistrationStatus;
          agreement_accepted: boolean;
          additional_data: Json;
          reviewed_by: string | null;
          reviewed_at: string | null;
          rejection_reason: string | null;
        };
        Insert: {
          id?: number;
          tournament_id: number;
          user_id: string;
          created_at?: string;
          registration_type?: "individual" | "team";
          team_id?: number | null;
          status?: RegistrationStatus;
          agreement_accepted?: boolean;
          additional_data?: Json;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          rejection_reason?: string | null;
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
          slug: string;
          tag: string;
          description: string;
          logo_url: string | null;
          cover_url: string | null;
          city: string;
          country: string;
          accepting_members: boolean;
          status: TeamStatus;
          updated_at: string;
        };
        Insert: {
          id?: number;
          name: string;
          game: string;
          points?: number;
          owner_id: string;
          created_at?: string;
          slug?: string;
          tag?: string;
          description?: string;
          logo_url?: string | null;
          cover_url?: string | null;
          city?: string;
          country?: string;
          accepting_members?: boolean;
          status?: TeamStatus;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["teams"]["Insert"]>;
        Relationships: [];
      };
      games: TableDefinition<
        {
          id: number;
          name: string;
          slug: string;
          genre: string;
          platform: string;
          logo_url: string | null;
          cover_url: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        },
        {
          id?: number;
          name: string;
          slug: string;
          genre?: string;
          platform?: string;
          logo_url?: string | null;
          cover_url?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        }
      >;
      team_members: TableDefinition<
        {
          team_id: number;
          user_id: string;
          role: "captain" | "player" | "substitute" | "coach" | "manager";
          status: "active" | "removed" | "left";
          joined_at: string;
        },
        {
          team_id: number;
          user_id: string;
          role?: "captain" | "player" | "substitute" | "coach" | "manager";
          status?: "active" | "removed" | "left";
          joined_at?: string;
        }
      >;
      team_invitations: TableDefinition<
        {
          id: number;
          team_id: number;
          invited_user_id: string;
          invited_by: string;
          status: "pending" | "accepted" | "rejected" | "expired";
          message: string;
          created_at: string;
          responded_at: string | null;
        },
        {
          id?: number;
          team_id: number;
          invited_user_id: string;
          invited_by: string;
          status?: "pending" | "accepted" | "rejected" | "expired";
          message?: string;
          created_at?: string;
          responded_at?: string | null;
        }
      >;
      team_join_requests: TableDefinition<
        {
          id: number;
          team_id: number;
          user_id: string;
          message: string;
          status: "pending" | "approved" | "rejected";
          reviewed_by: string | null;
          reviewed_at: string | null;
          created_at: string;
        },
        {
          id?: number;
          team_id: number;
          user_id: string;
          message?: string;
          status?: "pending" | "approved" | "rejected";
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          created_at?: string;
        }
      >;
      notifications: TableDefinition<
        {
          id: number;
          user_id: string;
          title: string;
          body: string;
          type: "team" | "tournament" | "system" | "achievement";
          related_type: string | null;
          related_id: string | null;
          is_read: boolean;
          created_at: string;
        },
        {
          id?: number;
          user_id: string;
          title: string;
          body?: string;
          type?: "team" | "tournament" | "system" | "achievement";
          related_type?: string | null;
          related_id?: string | null;
          is_read?: boolean;
          created_at?: string;
        }
      >;
      articles: TableDefinition<
        {
          id: number;
          title: string;
          slug: string;
          cover_image: string | null;
          category: string;
          body: string;
          status: "draft" | "published" | "archived";
          author_id: string | null;
          published_at: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: number;
          title: string;
          slug: string;
          cover_image?: string | null;
          category?: string;
          body: string;
          status?: "draft" | "published" | "archived";
          author_id?: string | null;
          published_at?: string | null;
          created_at?: string;
          updated_at?: string;
        }
      >;
      tournament_rules: TableDefinition<
        { id: number; tournament_id: number; title: string; description: string; sort_order: number },
        { id?: number; tournament_id: number; title: string; description?: string; sort_order?: number }
      >;
      tournament_schedule: TableDefinition<
        { id: number; tournament_id: number; title: string; description: string; scheduled_at: string; sort_order: number },
        { id?: number; tournament_id: number; title: string; description?: string; scheduled_at: string; sort_order?: number }
      >;
      tournament_participants: TableDefinition<
        {
          id: number;
          tournament_id: number;
          registration_id: number;
          participant_type: "individual" | "team";
          user_id: string | null;
          team_id: number | null;
          seed_number: number | null;
          status: "active" | "disqualified" | "withdrawn";
          created_at: string;
        },
        {
          id?: number;
          tournament_id: number;
          registration_id: number;
          participant_type: "individual" | "team";
          user_id?: string | null;
          team_id?: number | null;
          seed_number?: number | null;
          status?: "active" | "disqualified" | "withdrawn";
          created_at?: string;
        }
      >;
      tournament_results: TableDefinition<
        {
          id: number;
          tournament_id: number;
          participant_id: number;
          rank: number;
          points: number;
          prize: string;
          result_notes: string;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        },
        {
          id?: number;
          tournament_id: number;
          participant_id: number;
          rank: number;
          points?: number;
          prize?: string;
          result_notes?: string;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        }
      >;
      tournament_updates: TableDefinition<
        {
          id: number;
          tournament_id: number;
          title: string;
          body: string;
          type: "announcement" | "update" | "warning" | "result";
          created_by: string | null;
          created_at: string;
        },
        {
          id?: number;
          tournament_id: number;
          title: string;
          body: string;
          type?: "announcement" | "update" | "warning" | "result";
          created_by?: string | null;
          created_at?: string;
        }
      >;
      user_reports: TableDefinition<
        {
          id: number;
          reporter_id: string;
          target_type: "user" | "team" | "tournament" | "article";
          target_id: string;
          reason: string;
          details: string;
          status: "open" | "reviewing" | "resolved" | "dismissed";
          resolved_by: string | null;
          resolved_at: string | null;
          created_at: string;
        },
        {
          id?: number;
          reporter_id: string;
          target_type: "user" | "team" | "tournament" | "article";
          target_id: string;
          reason: string;
          details?: string;
          status?: "open" | "reviewing" | "resolved" | "dismissed";
          resolved_by?: string | null;
          resolved_at?: string | null;
          created_at?: string;
        }
      >;
      partners: TableDefinition<
        {
          id: number;
          name: string;
          logo_url: string | null;
          website_url: string | null;
          type: "sponsor" | "telecom" | "university" | "media" | "technology" | "retail";
          status: "active" | "inactive";
          created_at: string;
        },
        {
          id?: number;
          name: string;
          logo_url?: string | null;
          website_url?: string | null;
          type?: "sponsor" | "telecom" | "university" | "media" | "technology" | "retail";
          status?: "active" | "inactive";
          created_at?: string;
        }
      >;
      profiles: {
        Row: {
          id: string;
          display_name: string;
          username: string;
          city: string;
          favorite_games: string[];
          account_type: "player" | "streamer" | "developer" | "designer" | "organizer" | "company" | "university";
          phone: string;
          birth_date: string | null;
          skill_level: "beginner" | "intermediate" | "advanced" | "professional" | null;
          interests: string[];
          bio: string;
          avatar_url: string | null;
          social_links: Json;
          onboarding_completed: boolean;
          terms_accepted_at: string | null;
          marketing_consent: boolean;
          updated_at: string;
          is_public: boolean;
          created_at: string;
        };
        Insert: {
          id: string;
          display_name?: string;
          username?: string;
          city?: string;
          favorite_games?: string[];
          account_type?: "player" | "streamer" | "developer" | "designer" | "organizer" | "company" | "university";
          phone?: string;
          birth_date?: string | null;
          skill_level?: "beginner" | "intermediate" | "advanced" | "professional" | null;
          interests?: string[];
          bio?: string;
          avatar_url?: string | null;
          social_links?: Json;
          onboarding_completed?: boolean;
          terms_accepted_at?: string | null;
          marketing_consent?: boolean;
          updated_at?: string;
          is_public?: boolean;
          created_at?: string;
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
          role: "admin" | "super_admin" | "organizer" | "tournament_manager" | "content_manager" | "support_agent";
          created_at: string;
        };
        Insert: {
          user_id: string;
          role: "admin" | "super_admin" | "organizer" | "tournament_manager" | "content_manager" | "support_agent";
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
      get_admin_analytics: {
        Args: Record<PropertyKey, never>;
        Returns: Json;
      };
      admin_set_team_status: {
        Args: { p_status: "active" | "suspended" | "deleted"; p_team_id: number };
        Returns: undefined;
      };
      can_create_tournament: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      can_manage_content: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      can_manage_tournament: {
        Args: { p_tournament_id: number };
        Returns: boolean;
      };
      get_my_teams: {
        Args: Record<PropertyKey, never>;
        Returns: Array<{
          id: number;
          name: string;
          game: string;
          points: number;
        }>;
      };
      get_my_profile: {
        Args: Record<PropertyKey, never>;
        Returns: Array<Database["public"]["Tables"]["profiles"]["Row"]>;
      };
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      is_team_captain: {
        Args: { p_team_id: number };
        Returns: boolean;
      };
      mark_notifications_read: {
        Args: { p_notification_ids?: number[] };
        Returns: undefined;
      };
      request_to_join_team: {
        Args: { p_team_id: number; p_message?: string };
        Returns: number;
      };
      invite_team_member: {
        Args: { p_team_id: number; p_username: string; p_message?: string };
        Returns: number;
      };
      respond_to_team_invitation: {
        Args: { p_invitation_id: number; p_accept: boolean };
        Returns: undefined;
      };
      review_team_join_request: {
        Args: { p_request_id: number; p_status: "approved" | "rejected" };
        Returns: undefined;
      };
      review_tournament_registration: {
        Args: { p_registration_id: number; p_status: "approved" | "rejected" | "waitlisted"; p_reason?: string };
        Returns: undefined;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
