import { useCallback, useEffect, useState } from 'react';

import type { Habit } from '@/features/habits/hooks/useHabits';
import { supabase } from '@/lib/supabase';

const LOAD_ERROR = 'Gearchiveerde gewoontes laden mislukt.';

/** The archived habits, loaded while `enabled` (the list is rarely opened). */
export function useArchivedHabits(enabled: boolean) {
  const [habits, setHabits] = useState<Habit[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    async function load() {
      const { data, error: loadError } = await supabase
        .from('habits')
        .select('*')
        .not('archived_at', 'is', null)
        .order('archived_at', { ascending: false });
      if (cancelled) return;
      if (loadError) {
        setError(LOAD_ERROR);
      } else {
        setHabits(data);
        setError(null);
      }
      setIsLoading(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  /** Drops a habit from the list once it has been restored. */
  const remove = useCallback(
    (habitId: string) => setHabits((previous) => previous.filter((habit) => habit.id !== habitId)),
    [],
  );

  return { habits, isLoading, error, remove };
}
