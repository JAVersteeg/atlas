import { useCallback, useEffect, useState } from 'react';

import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

export type TodoList = Database['public']['Tables']['todo_lists']['Row'];

const LOAD_ERROR = 'Lijsten laden mislukt. Controleer je verbinding.';
const SAVE_ERROR = 'Opslaan mislukt. Probeer het opnieuw.';

function fetchLists() {
  return supabase.from('todo_lists').select('*').order('position').order('created_at');
}

/** The todo lists, in order, with add, rename and delete. */
export function useTodoLists() {
  const [lists, setLists] = useState<TodoList[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const apply = useCallback((result: Awaited<ReturnType<typeof fetchLists>>) => {
    if (result.error) {
      setError(LOAD_ERROR);
    } else {
      setLists(result.data);
      setError(null);
    }
    setIsLoading(false);
  }, []);

  const reload = useCallback(async () => apply(await fetchLists()), [apply]);

  useEffect(() => {
    let cancelled = false;
    void fetchLists().then((result) => {
      if (!cancelled) apply(result);
    });
    return () => {
      cancelled = true;
    };
  }, [apply]);

  /** Resolves to true once the list is stored. */
  const addList = useCallback(
    async (name: string): Promise<boolean> => {
      const trimmed = name.trim();
      if (!trimmed) return false;
      const position = lists.reduce((max, list) => Math.max(max, list.position), -1) + 1;
      const { data, error: insertError } = await supabase
        .from('todo_lists')
        .insert({ name: trimmed, position })
        .select()
        .single();
      if (insertError) {
        setError(SAVE_ERROR);
        return false;
      }
      setLists((previous) => [...previous, data]);
      setError(null);
      return true;
    },
    [lists],
  );

  const renameList = useCallback(async (listId: string, name: string): Promise<boolean> => {
    const trimmed = name.trim();
    if (!trimmed) return false;
    const { error: updateError } = await supabase
      .from('todo_lists')
      .update({ name: trimmed })
      .eq('id', listId);
    if (updateError) {
      setError(SAVE_ERROR);
      return false;
    }
    setLists((previous) =>
      previous.map((list) => (list.id === listId ? { ...list, name: trimmed } : list)),
    );
    setError(null);
    return true;
  }, []);

  const setFavorite = useCallback(async (listId: string, isFavorite: boolean): Promise<boolean> => {
    const { error: updateError } = await supabase
      .from('todo_lists')
      .update({ is_favorite: isFavorite })
      .eq('id', listId);
    if (updateError) {
      setError(SAVE_ERROR);
      return false;
    }
    setLists((previous) =>
      previous.map((list) => (list.id === listId ? { ...list, is_favorite: isFavorite } : list)),
    );
    setError(null);
    return true;
  }, []);

  /** Deletes the list and, with it, its todos. */
  const deleteList = useCallback(async (listId: string): Promise<boolean> => {
    const { error: deleteError } = await supabase.from('todo_lists').delete().eq('id', listId);
    if (deleteError) {
      setError(SAVE_ERROR);
      return false;
    }
    setLists((previous) => previous.filter((list) => list.id !== listId));
    setError(null);
    return true;
  }, []);

  return { lists, isLoading, error, reload, addList, renameList, setFavorite, deleteList };
}
