import { useCallback, useEffect, useState } from 'react';

import { categoryNames } from '@/features/habits/habitCategories';
import { noteHabitChanged, type Habit, type HabitChanges } from '@/features/habits/hooks/useHabits';
import { supabase } from '@/lib/supabase';

const LOAD_ERROR = 'Gewoonte laden mislukt. Controleer je verbinding.';
const SAVE_ERROR = 'Opslaan mislukt. Probeer het opnieuw.';

/** One habit to edit from its own screen, with the categories in use. */
export function useHabitEditor(habitId: string) {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void supabase
      .from('habits')
      .select('*')
      .is('archived_at', null)
      .then(({ data, error: loadError }) => {
        if (cancelled) return;
        if (loadError) setError(LOAD_ERROR);
        else setHabits(data);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /** Resolves to true once the change is stored. */
  const update = useCallback(
    async (changes: HabitChanges | { archived_at: string }): Promise<boolean> => {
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
      noteHabitChanged();
      return true;
    },
    [habitId],
  );

  const archive = useCallback(() => update({ archived_at: new Date().toISOString() }), [update]);

  return {
    habit: habits.find((habit) => habit.id === habitId) ?? null,
    categories: categoryNames(habits),
    error,
    save: update,
    archive,
  };
}
