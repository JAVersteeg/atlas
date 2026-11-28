import { useEffect, useState } from 'react';

import { cachedHistory, loadHistory } from '@/features/habits/habitHistory';

const LOAD_ERROR = 'Geschiedenis laden mislukt. Controleer je verbinding.';

/**
 * Every day a habit was checked, oldest first. A cached copy shows at once and is refreshed in
 * the background; the spinner only appears when nothing is cached yet.
 */
export function useHabitHistory(habitId: string) {
  const [days, setDays] = useState<string[]>(() => cachedHistory(habitId) ?? []);
  const [isLoading, setIsLoading] = useState(() => cachedHistory(habitId) === undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const loaded = await loadHistory(habitId);
      if (cancelled) return;
      if (loaded) {
        setDays(loaded);
        setError(null);
      } else {
        setError(LOAD_ERROR);
      }
      setIsLoading(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [habitId]);

  return { days, isLoading, error };
}
