import { useCallback, useEffect, useState } from 'react';

import type { Exercise } from '@/features/fitness/sets';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

type ExerciseInsert = Database['public']['Tables']['exercises']['Insert'];

const LOAD_ERROR = 'Oefeningen laden mislukt. Controleer je verbinding.';
const SAVE_ERROR = 'Opslaan mislukt. Bestaat de naam al?';

/** Every active exercise, when each was last trained, and which are already logged on `day`. */
export function useExercises(day: string) {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [lastDays, setLastDays] = useState<ReadonlyMap<string, string>>(new Map());
  const [doneOnDay, setDoneOnDay] = useState<ReadonlySet<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const [exercisesResult, lastResult, dayResult] = await Promise.all([
        supabase.from('exercises').select('*').is('archived_at', null),
        supabase.from('exercise_last_days').select('exercise_id, last_day'),
        supabase.from('exercise_sets').select('exercise_id').eq('day', day),
      ]);
      const { data: rows, error: exercisesError } = exercisesResult;
      const { data: lastRows, error: lastError } = lastResult;
      const { data: dayRows, error: dayError } = dayResult;
      if (cancelled) return;

      if (exercisesError || lastError || dayError) {
        setError(LOAD_ERROR);
      } else {
        setExercises(rows);
        setLastDays(new Map(lastRows.map((row) => [row.exercise_id, row.last_day])));
        setDoneOnDay(new Set(dayRows.map((row) => row.exercise_id)));
        setError(null);
      }
      setIsLoading(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [day]);

  /** Resolves to the new exercise, or null when it could not be stored. */
  const createExercise = useCallback(async (fields: ExerciseInsert): Promise<Exercise | null> => {
    const { data, error: insertError } = await supabase
      .from('exercises')
      .insert({ ...fields, name: fields.name.trim() })
      .select()
      .single();
    if (insertError) {
      setError(SAVE_ERROR);
      return null;
    }
    setExercises((previous) => [...previous, data]);
    setError(null);
    return data;
  }, []);

  return { exercises, lastDays, doneOnDay, isLoading, error, createExercise };
}
