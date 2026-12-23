import { useCallback, useEffect, useState } from 'react';

import type { Note, NotePayload } from '@/features/notes/noteForm';
import { supabase } from '@/lib/supabase';

const LOAD_ERROR = 'Notitie laden mislukt. Controleer je verbinding.';

/** One note for the edit screen (none while adding), with save and delete. */
export function useNoteEditor(noteId: string | undefined) {
  const [note, setNote] = useState<Note | null>(null);
  const [isLoading, setIsLoading] = useState(noteId !== undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (noteId === undefined) return;
    let cancelled = false;
    void supabase
      .from('notes')
      .select('*')
      .eq('id', noteId)
      .single()
      .then(({ data, error: loadError }) => {
        if (cancelled) return;
        if (loadError) setError(LOAD_ERROR);
        else setNote(data);
        setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [noteId]);

  /** Resolves to true once the note is stored. */
  const save = useCallback(
    async (payload: NotePayload): Promise<boolean> => {
      const { error: writeError } =
        noteId === undefined
          ? await supabase.from('notes').insert(payload)
          : await supabase.from('notes').update(payload).eq('id', noteId);
      return !writeError;
    },
    [noteId],
  );

  /** Stores only the body, right after a checkbox was tapped. */
  const saveBody = useCallback(
    async (body: string): Promise<boolean> => {
      if (noteId === undefined) return false;
      const { error: writeError } = await supabase.from('notes').update({ body }).eq('id', noteId);
      return !writeError;
    },
    [noteId],
  );

  const remove = useCallback(async (): Promise<boolean> => {
    if (noteId === undefined) return false;
    const { error: deleteError } = await supabase.from('notes').delete().eq('id', noteId);
    return !deleteError;
  }, [noteId]);

  return { note, isLoading, error, save, saveBody, remove };
}
