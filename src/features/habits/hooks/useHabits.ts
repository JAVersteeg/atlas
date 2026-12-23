import { addDays } from 'date-fns';
import { useCallback, useEffect, useRef, useState } from 'react';

import { noteCheckin, preloadHistory } from '@/features/habits/habitHistory';
import { HABIT_DAY_COUNT, withDay, type HabitCheckins } from '@/features/habits/habitDays';
import { fromDayKey, toDayKey } from '@/lib/days';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

export type Habit = Database['public']['Tables']['habits']['Row'];
export type HabitChanges = Pick<Habit, 'name' | 'kind' | 'unit' | 'category'>;
/** Check-ins per habit id. Only the changed habit gets a new entry, so other rows skip rendering. */
export type CheckinsByHabit = Readonly<Record<string, HabitCheckins>>;

const LOAD_ERROR = 'Gewoontes laden mislukt. Controleer je verbinding.';
const SAVE_ERROR = 'Opslaan mislukt. Probeer het opnieuw.';

/** Set when a habit changed on another screen, so the list knows to load again. */
let changedElsewhere = false;

export function noteHabitChanged(): void {
  changedElsewhere = true;
}

/** Habits plus the check-ins of this month and the days on screen; changes are optimistic and roll back. */
export function useHabits(today: string) {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [checkins, setCheckins] = useState<CheckinsByHabit>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  // The latest check-ins, readable synchronously so a fast second tap sees the first one.
  const latest = useRef<CheckinsByHabit>({});

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const firstColumn = toDayKey(addDays(fromDayKey(today), 1 - HABIT_DAY_COUNT));
      const monthStart = `${today.slice(0, 8)}01`;
      const since = firstColumn < monthStart ? firstColumn : monthStart;
      const [habitsResult, checkinsResult] = await Promise.all([
        supabase
          .from('habits')
          .select('*')
          .is('archived_at', null)
          .order('position')
          .order('created_at'),
        // Newest first: past the server's row limit only the oldest days would be missing.
        supabase
          .from('habit_checkins')
          .select('habit_id, day, value')
          .gte('day', since)
          .order('day', { ascending: false }),
      ]);
      const { data: habitRows, error: habitsError } = habitsResult;
      const { data: checkinRows, error: checkinsError } = checkinsResult;
      if (cancelled) return;

      if (habitsError || checkinsError) {
        setError(LOAD_ERROR);
      } else {
        const grouped: Record<string, Map<string, number | null>> = {};
        for (const row of checkinRows) {
          (grouped[row.habit_id] ??= new Map()).set(row.day, row.value);
        }
        latest.current = grouped;
        setHabits(habitRows);
        // Fetch every habit's history now, so opening one later is instant.
        void preloadHistory();
        setCheckins(grouped);
        setError(null);
      }
      setIsLoading(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [today, version]);

  /** Loads again if a habit was changed on another screen; call it when the list is back in view. */
  const reloadIfChanged = useCallback(() => {
    if (!changedElsewhere) return;
    changedElsewhere = false;
    setVersion((current) => current + 1);
  }, []);

  /** Sets a day's value (null: plain check-in) or clears it (undefined); rolls back on failure. */
  const setDay = useCallback(
    async (habitId: string, day: string, value: number | null | undefined) => {
      const previous = latest.current[habitId]?.get(day);
      const apply = (next: number | null | undefined) => {
        latest.current = {
          ...latest.current,
          [habitId]: withDay(latest.current[habitId], day, next),
        };
        setCheckins(latest.current);
        noteCheckin(habitId, day, next !== undefined);
      };
      apply(value);
      setError(null);

      const { error: writeError } =
        value === undefined
          ? await supabase.from('habit_checkins').delete().eq('habit_id', habitId).eq('day', day)
          : await supabase
              .from('habit_checkins')
              .upsert({ habit_id: habitId, day, value }, { onConflict: 'habit_id,day' });

      if (writeError) {
        apply(previous);
        setError(SAVE_ERROR);
      }
    },
    [],
  );

  const toggle = useCallback(
    (habitId: string, day: string) =>
      setDay(habitId, day, latest.current[habitId]?.has(day) ? undefined : null),
    [setDay],
  );

  /** Resolves to true once the habit is stored. */
  const addHabit = useCallback(
    async (name: string): Promise<boolean> => {
      const trimmed = name.trim();
      if (!trimmed) return false;
      const position = habits.reduce((max, habit) => Math.max(max, habit.position), -1) + 1;

      const { data, error: insertError } = await supabase
        .from('habits')
        .insert({ name: trimmed, position })
        .select()
        .single();

      if (insertError) {
        setError(SAVE_ERROR);
        return false;
      }
      setHabits((previous) => [...previous, data]);
      setError(null);
      return true;
    },
    [habits],
  );

  /** Resolves to true once the changes are stored. */
  const updateHabit = useCallback(
    async (habitId: string, changes: HabitChanges): Promise<boolean> => {
      const { data, error: updateError } = await supabase
        .from('habits')
        .update(changes)
        .eq('id', habitId)
        .select()
        .single();

      if (updateError) {
        setError(SAVE_ERROR);
        return false;
      }
      setHabits((previous) => previous.map((habit) => (habit.id === habitId ? data : habit)));
      setError(null);
      return true;
    },
    [],
  );

  /** Resolves to true once the habit is active again. */
  const restoreHabit = useCallback(async (habitId: string): Promise<boolean> => {
    const { data, error: updateError } = await supabase
      .from('habits')
      .update({ archived_at: null })
      .eq('id', habitId)
      .select()
      .single();

    if (updateError) {
      setError(SAVE_ERROR);
      return false;
    }
    setHabits((previous) => [...previous, data]);
    setError(null);
    return true;
  }, []);

  const archiveHabit = useCallback(async (habitId: string) => {
    const { error: updateError } = await supabase
      .from('habits')
      .update({ archived_at: new Date().toISOString() })
      .eq('id', habitId);

    if (updateError) {
      setError(SAVE_ERROR);
      return;
    }
    setHabits((previous) => previous.filter((habit) => habit.id !== habitId));
    setError(null);
  }, []);

  return {
    habits,
    checkins,
    isLoading,
    error,
    toggle,
    setDay,
    addHabit,
    updateHabit,
    archiveHabit,
    restoreHabit,
    reloadIfChanged,
  };
}
