// Hand-written, not generated: update it with every migration.
export type ExerciseCategory =
  'abs' | 'back' | 'biceps' | 'chest' | 'legs' | 'shoulders' | 'triceps';
export type ExerciseKind = 'weight_reps' | 'time';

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
    };
    Views: {
      exercise_last_days: {
        Row: {
          exercise_id: string;
          last_day: string;
        };
        Relationships: [];
      };
    };
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
