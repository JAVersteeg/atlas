import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';

import type { Exercise, ExerciseSet } from '@/features/fitness/sets';
import { supabase } from '@/lib/supabase';

export interface DayExercise {
  exercise: Pick<Exercise, 'id' | 'name' | 'kind' | 'bodyweight'>;
  sets: ExerciseSet[];
}

const LOAD_ERROR = 'Training laden mislukt. Controleer je verbinding.';

/** The day's sets grouped per exercise, in the order they were logged; reloads on focus. */
export function useDaySets(day: string) {
  const [exercises, setExercises] = useState<DayExercise[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;

      async function load() {
        const { data, error: loadError } = await supabase
          .from('exercise_sets')
          .select('*, exercises(id, name, kind, bodyweight)')
          .eq('day', day)
          .order('created_at')
          .order('position');
        if (cancelled) return;
        if (loadError) {
          setError(LOAD_ERROR);
        } else {
          const groups = new Map<string, DayExercise>();
          for (const { exercises: exercise, ...set } of data) {
            if (!exercise) continue;
            const group = groups.get(exercise.id) ?? { exercise, sets: [] };
            group.sets.push(set);
            groups.set(exercise.id, group);
          }
          for (const group of groups.values()) group.sets.sort((a, b) => a.position - b.position);
          setExercises([...groups.values()]);
          setError(null);
        }
        setIsLoading(false);
      }

      void load();
      return () => {
        cancelled = true;
      };
    }, [day]),
  );

  return { exercises, isLoading, error };
}
