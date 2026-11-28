import { useCallback, useEffect, useState } from 'react';

import {
  nextPosition,
  sortSets,
  type Exercise,
  type ExerciseSet,
  type SetValues,
} from '@/features/fitness/sets';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

type ExerciseUpdate = Database['public']['Tables']['exercises']['Update'];

const LOAD_ERROR = 'Oefening laden mislukt. Controleer je verbinding.';
const SAVE_ERROR = 'Opslaan mislukt. Probeer het opnieuw.';
/** PostgREST returns at most this many rows per request. */
const PAGE = 1000;

/** The columns a set stores for its exercise's kind. */
function toColumns(values: SetValues, exercise: Exercise) {
  return {
    weight_kg: values.weightKg,
    reps: exercise.kind === 'time' ? null : values.reps,
    seconds: exercise.kind === 'time' ? values.seconds : null,
  };
}

/** One exercise with every set (oldest first) and note, plus the writes the log screen needs. */
export function useExerciseLog(exerciseId: string) {
  const [exercise, setExercise] = useState<Exercise | null>(null);
  const [sets, setSets] = useState<ExerciseSet[]>([]);
  const [notes, setNotes] = useState<Readonly<Record<string, string>>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const [exerciseResult, notesResult] = await Promise.all([
        supabase.from('exercises').select('*').eq('id', exerciseId).single(),
        supabase.from('exercise_notes').select('day, note').eq('exercise_id', exerciseId),
      ]);
      const loaded: ExerciseSet[] = [];
      let setsFailed = false;
      for (let from = 0; ; from += PAGE) {
        const { data, error: setsError } = await supabase
          .from('exercise_sets')
          .select('*')
          .eq('exercise_id', exerciseId)
          .order('day')
          .order('position')
          .range(from, from + PAGE - 1);
        if (setsError) {
          setsFailed = true;
          break;
        }
        loaded.push(...data);
        if (data.length < PAGE) break;
      }
      if (cancelled) return;

      const { data: exerciseRow, error: exerciseError } = exerciseResult;
      const { data: noteRows, error: notesError } = notesResult;
      if (exerciseError || notesError || setsFailed) {
        setError(LOAD_ERROR);
      } else {
        setExercise(exerciseRow);
        setSets(loaded);
        setNotes(Object.fromEntries(noteRows.map((row) => [row.day, row.note])));
        setError(null);
      }
      setIsLoading(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [exerciseId]);

  /** Runs one write with the saving flag up; resolves to whether it succeeded. */
  const write = useCallback(async (run: () => Promise<boolean>) => {
    setIsSaving(true);
    const ok = await run();
    setIsSaving(false);
    setError(ok ? null : SAVE_ERROR);
    return ok;
  }, []);

  const addSet = useCallback(
    (day: string, values: SetValues) =>
      write(async () => {
        if (!exercise) return false;
        const { data, error: insertError } = await supabase
          .from('exercise_sets')
          .insert({
            exercise_id: exercise.id,
            day,
            position: nextPosition(sets, day),
            ...toColumns(values, exercise),
          })
          .select()
          .single();
        if (insertError) return false;
        setSets((previous) => sortSets([...previous, data]));
        return true;
      }),
    [exercise, sets, write],
  );

  const updateSet = useCallback(
    (id: string, values: SetValues) =>
      write(async () => {
        if (!exercise) return false;
        const { data, error: updateError } = await supabase
          .from('exercise_sets')
          .update(toColumns(values, exercise))
          .eq('id', id)
          .select()
          .single();
        if (updateError) return false;
        setSets((previous) => previous.map((set) => (set.id === id ? data : set)));
        return true;
      }),
    [exercise, write],
  );

  const deleteSet = useCallback(
    (id: string) =>
      write(async () => {
        const { error: deleteError } = await supabase.from('exercise_sets').delete().eq('id', id);
        if (deleteError) return false;
        setSets((previous) => previous.filter((set) => set.id !== id));
        return true;
      }),
    [write],
  );

  /** Stores the day's note, or removes it when empty. */
  const saveNote = useCallback(
    (day: string, text: string) =>
      write(async () => {
        const note = text.trim();
        if ((notes[day] ?? '') === note) return true;
        const { error: noteError } = note
          ? await supabase
              .from('exercise_notes')
              .upsert({ exercise_id: exerciseId, day, note }, { onConflict: 'exercise_id,day' })
          : await supabase
              .from('exercise_notes')
              .delete()
              .eq('exercise_id', exerciseId)
              .eq('day', day);
        if (noteError) return false;
        setNotes((previous) => {
          const next = { ...previous };
          if (note) next[day] = note;
          else delete next[day];
          return next;
        });
        return true;
      }),
    [exerciseId, notes, write],
  );

  const updateExercise = useCallback(
    (fields: ExerciseUpdate) =>
      write(async () => {
        const { data, error: updateError } = await supabase
          .from('exercises')
          .update(fields)
          .eq('id', exerciseId)
          .select()
          .single();
        if (updateError) return false;
        setExercise(data);
        return true;
      }),
    [exerciseId, write],
  );

  return {
    exercise,
    sets,
    notes,
    isLoading,
    isSaving,
    error,
    addSet,
    updateSet,
    deleteSet,
    saveNote,
    updateExercise,
  };
}
