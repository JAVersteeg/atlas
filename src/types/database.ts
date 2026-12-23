// Hand-written, not generated: update it with every migration.
export type ExerciseCategory =
  'abs' | 'back' | 'biceps' | 'chest' | 'legs' | 'shoulders' | 'triceps';
export type ExerciseKind = 'weight_reps' | 'time';
export type Sport = 'kracht' | 'hardlopen' | 'fietsen' | 'zwemmen' | 'wandelen' | 'overig';
export interface MailAddress {
  name: string;
  address: string;
}

export interface Database {
  public: {
    Tables: {
      habits: {
        Row: {
          id: string;
          name: string;
          position: number;
          kind: 'yes_no' | 'numeric';
          unit: string | null;
          category: string | null;
          archived_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          position?: number;
          kind?: 'yes_no' | 'numeric';
          unit?: string | null;
          category?: string | null;
          archived_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          position?: number;
          kind?: 'yes_no' | 'numeric';
          unit?: string | null;
          category?: string | null;
          archived_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      habit_checkins: {
        Row: {
          habit_id: string;
          day: string;
          value: number | null;
          created_at: string;
        };
        Insert: {
          habit_id: string;
          day: string;
          value?: number | null;
          created_at?: string;
        };
        Update: {
          habit_id?: string;
          day?: string;
          value?: number | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'habit_checkins_habit_id_fkey';
            columns: ['habit_id'];
            isOneToOne: false;
            referencedRelation: 'habits';
            referencedColumns: ['id'];
          },
        ];
      };
      exercises: {
        Row: {
          id: string;
          name: string;
          category: ExerciseCategory;
          kind: ExerciseKind;
          bodyweight: boolean;
          weight_step: number;
          archived_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          category: ExerciseCategory;
          kind?: ExerciseKind;
          bodyweight?: boolean;
          weight_step?: number;
          archived_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          category?: ExerciseCategory;
          kind?: ExerciseKind;
          bodyweight?: boolean;
          weight_step?: number;
          archived_at?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      exercise_sets: {
        Row: {
          id: string;
          exercise_id: string;
          day: string;
          position: number;
          weight_kg: number;
          reps: number | null;
          seconds: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          exercise_id: string;
          day: string;
          position: number;
          weight_kg?: number;
          reps?: number | null;
          seconds?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          exercise_id?: string;
          day?: string;
          position?: number;
          weight_kg?: number;
          reps?: number | null;
          seconds?: number | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'exercise_sets_exercise_id_fkey';
            columns: ['exercise_id'];
            isOneToOne: false;
            referencedRelation: 'exercises';
            referencedColumns: ['id'];
          },
        ];
      };
      exercise_notes: {
        Row: {
          exercise_id: string;
          day: string;
          note: string;
          created_at: string;
        };
        Insert: {
          exercise_id: string;
          day: string;
          note: string;
          created_at?: string;
        };
        Update: {
          exercise_id?: string;
          day?: string;
          note?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'exercise_notes_exercise_id_fkey';
            columns: ['exercise_id'];
            isOneToOne: false;
            referencedRelation: 'exercises';
            referencedColumns: ['id'];
          },
        ];
      };
      todo_lists: {
        Row: {
          id: string;
          name: string;
          position: number;
          is_favorite: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          position?: number;
          is_favorite?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          position?: number;
          is_favorite?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      todos: {
        Row: {
          id: string;
          list_id: string;
          title: string;
          notes: string | null;
          due_date: string | null;
          remind_at: string | null;
          completed_at: string | null;
          opened_at: string | null;
          context: string;
          position: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          list_id: string;
          title: string;
          notes?: string | null;
          due_date?: string | null;
          remind_at?: string | null;
          completed_at?: string | null;
          opened_at?: string | null;
          context?: string;
          position?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          list_id?: string;
          title?: string;
          notes?: string | null;
          due_date?: string | null;
          remind_at?: string | null;
          completed_at?: string | null;
          opened_at?: string | null;
          context?: string;
          position?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'todos_list_id_fkey';
            columns: ['list_id'];
            isOneToOne: false;
            referencedRelation: 'todo_lists';
            referencedColumns: ['id'];
          },
        ];
      };
      todo_settings: {
        Row: {
          id: boolean;
          all_is_favorite: boolean;
          last_list_id: string | null;
        };
        Insert: {
          id?: boolean;
          all_is_favorite?: boolean;
          last_list_id?: string | null;
        };
        Update: {
          id?: boolean;
          all_is_favorite?: boolean;
          last_list_id?: string | null;
        };
        Relationships: [];
      };
      push_devices: {
        Row: {
          expo_token: string;
          created_at: string;
          last_seen_at: string;
        };
        Insert: {
          expo_token: string;
          created_at?: string;
          last_seen_at?: string;
        };
        Update: {
          expo_token?: string;
          created_at?: string;
          last_seen_at?: string;
        };
        Relationships: [];
      };
      mail_folders: {
        Row: {
          id: string;
          path: string;
          special_use: string | null;
          sync_enabled: boolean;
          hidden: boolean;
          uidvalidity: number | null;
          last_uid: number;
          backfill_before_uid: number | null;
          reconciled_at: string | null;
          synced_at: string | null;
          last_error: string | null;
          created_at: string;
        };
        Insert: never;
        // The app may only hide or show a folder; the sync owns every other column.
        Update: { hidden?: boolean };
        Relationships: [];
      };
      mail_messages: {
        Row: {
          id: string;
          folder_id: string;
          uid: number;
          message_id: string | null;
          thread_key: string;
          subject: string;
          from_name: string | null;
          from_address: string | null;
          to_addrs: MailAddress[];
          cc_addrs: MailAddress[];
          sent_at: string;
          flags: string[];
          snippet: string;
          body_text: string | null;
          body_html: string | null;
          has_attachments: boolean;
          size: number;
          headers: Record<string, string>;
          /** Set by the sync for mail that arrived after triage existed; null for imported mail. */
          class: 'personal' | 'bulk' | 'automated' | null;
          created_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      mail_vips: {
        Row: {
          /** Lower-case sender address. */
          address: string;
          created_at: string;
        };
        Insert: { address: string; created_at?: string };
        Update: never;
        Relationships: [];
      };
      todo_suggestions: {
        Row: {
          id: string;
          thread_key: string;
          message_id: string | null;
          title: string;
          sender: string;
          status: 'open' | 'accepted' | 'dismissed';
          todo_id: string | null;
          created_at: string;
          resolved_at: string | null;
        };
        // The sync creates suggestions; the app only resolves them.
        Insert: never;
        Update: {
          status?: 'open' | 'accepted' | 'dismissed';
          todo_id?: string | null;
          resolved_at?: string | null;
        };
        Relationships: [];
      };
      calendar_events: {
        Row: {
          id: string;
          calendar_id: string;
          event_id: string;
          title: string;
          location: string | null;
          all_day: boolean;
          starts_at: string | null;
          ends_at: string | null;
          start_day: string | null;
          end_day: string | null;
          color: string;
          event_type: string;
          synced_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
      calendar_note_dismissals: {
        Row: {
          event_id: string;
          dismissed_at: string;
        };
        Insert: {
          event_id: string;
          dismissed_at?: string;
        };
        Update: {
          event_id?: string;
          dismissed_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'calendar_note_dismissals_event_id_fkey';
            columns: ['event_id'];
            isOneToOne: true;
            referencedRelation: 'calendar_events';
            referencedColumns: ['id'];
          },
        ];
      };
      backlog: {
        Row: {
          id: boolean;
          body: string;
        };
        Insert: {
          id?: boolean;
          body?: string;
        };
        Update: {
          id?: boolean;
          body?: string;
        };
        Relationships: [];
      };
      notes: {
        Row: {
          id: string;
          title: string;
          body: string;
          is_favorite: boolean;
          context: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          body?: string;
          is_favorite?: boolean;
          context?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          body?: string;
          is_favorite?: boolean;
          context?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      planned_trainings: {
        Row: {
          id: string;
          day: string;
          sport: Sport;
          name: string;
          description: string | null;
          calendar_event_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          day: string;
          sport: Sport;
          name: string;
          description?: string | null;
          calendar_event_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          day?: string;
          sport?: Sport;
          name?: string;
          description?: string | null;
          calendar_event_id?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'planned_trainings_calendar_event_id_fkey';
            columns: ['calendar_event_id'];
            isOneToOne: false;
            referencedRelation: 'calendar_events';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      exercise_last_days: {
        Row: {
          exercise_id: string;
          last_day: string;
        };
        Relationships: [];
      };
      mail_unread_counts: {
        Row: {
          folder_id: string;
          unread: number;
        };
        Relationships: [];
      };
    };
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
