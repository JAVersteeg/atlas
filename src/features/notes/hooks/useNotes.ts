import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';

import type { NoteListItem } from '@/features/notes/noteList';
import { supabase } from '@/lib/supabase';

const LOAD_ERROR = 'Notities laden mislukt. Controleer je verbinding.';

/** All notes without their bodies. Notes are edited on a stacked screen, so it reloads on focus. */
export function useNotes() {
  const [notes, setNotes] = useState<NoteListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latest.current;
    const { data, error: loadError } = await supabase
      .from('notes')
      .select('id, title, is_favorite, context, updated_at')
      .order('updated_at', { ascending: false });
    if (request !== latest.current) return;
    if (loadError) {
      setError(LOAD_ERROR);
    } else {
      setNotes(data);
      setError(null);
    }
    setIsLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  return { notes, isLoading, error, reload };
}
