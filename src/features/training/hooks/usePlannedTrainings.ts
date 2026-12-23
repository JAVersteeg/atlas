import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';

import type { PlannedTraining } from '@/features/training/nextTrainings';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

type TrainingInsert = Database['public']['Tables']['planned_trainings']['Insert'];

const byDay = (a: PlannedTraining, b: PlannedTraining) => a.day.localeCompare(b.day);

const LOAD_ERROR = 'Trainingen laden mislukt. Controleer je verbinding.';
const SAVE_ERROR = 'Opslaan mislukt. Probeer het opnieuw.';

function fetchFrom(fromDay: string) {
  return supabase
    .from('planned_trainings')
    .select('*')
    .gte('day', fromDay)
    .order('day', { ascending: true })
    .order('created_at', { ascending: true });
}

/** Planned trainings from `fromDay` on. Reloads on focus. */
export function usePlannedTrainings(fromDay: string) {
  const [trainings, setTrainings] = useState<PlannedTraining[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  useFocusEffect(
    useCallback(() => {
      const request = ++latest.current;
      void fetchFrom(fromDay).then(({ data, error: loadError }) => {
        if (request !== latest.current) return;
        if (loadError) setError(LOAD_ERROR);
        else {
          setTrainings(data);
          setError(null);
        }
        setIsLoading(false);
      });
    }, [fromDay]),
  );

  /** Resolves to true once the training is stored. */
  const addTraining = useCallback(async (payload: TrainingInsert): Promise<boolean> => {
    const { data, error: insertError } = await supabase
      .from('planned_trainings')
      .insert(payload)
      .select()
      .single();
    if (insertError) {
      setError(SAVE_ERROR);
      return false;
    }
    setTrainings((current) => [...current, data].sort(byDay));
    setError(null);
    return true;
  }, []);

  /** Resolves to true once the change is stored. */
  const updateTraining = useCallback(
    async (id: string, payload: TrainingInsert): Promise<boolean> => {
      const { data, error: updateError } = await supabase
        .from('planned_trainings')
        .update(payload)
        .eq('id', id)
        .select()
        .single();
      if (updateError) {
        setError(SAVE_ERROR);
        return false;
      }
      setTrainings((current) => current.map((t) => (t.id === id ? data : t)).sort(byDay));
      setError(null);
      return true;
    },
    [],
  );

  const removeTraining = useCallback(async (id: string) => {
    let removed: PlannedTraining | undefined;
    setTrainings((current) => {
      removed = current.find((t) => t.id === id);
      return current.filter((t) => t.id !== id);
    });
    const { error: deleteError } = await supabase.from('planned_trainings').delete().eq('id', id);
    if (deleteError) {
      if (removed) {
        const restored = removed;
        setTrainings((current) => [...current, restored].sort(byDay));
      }
      setError(SAVE_ERROR);
    }
  }, []);

  return { trainings, isLoading, error, addTraining, updateTraining, removeTraining };
}
