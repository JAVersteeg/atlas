import { useCallback, useEffect, useState } from 'react';

import type { Todo, TodoPayload } from '@/features/todos/todoForm';
import { supabase } from '@/lib/supabase';

const LOAD_ERROR = 'Todo laden mislukt. Controleer je verbinding.';
const SAVE_ERROR = 'Opslaan mislukt. Probeer het opnieuw.';

/** One todo for the edit screen (none while adding), with save and delete. */
export function useTodoEditor(todoId: string | undefined) {
  const [todo, setTodo] = useState<Todo | null>(null);
  const [isLoading, setIsLoading] = useState(todoId !== undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (todoId === undefined) return;
    const id = todoId;
    let cancelled = false;

    async function load() {
      const { data, error: loadError } = await supabase
        .from('todos')
        .select('*')
        .eq('id', id)
        .single();
      if (cancelled) return;
      if (loadError) {
        setError(LOAD_ERROR);
      } else {
        setTodo(data);
        // Opening it is what clears the unread dot.
        if (data.opened_at === null) {
          const { error: openError } = await supabase
            .from('todos')
            .update({ opened_at: new Date().toISOString() })
            .eq('id', id);
          if (openError) console.warn('Marking the todo as opened failed.', openError.message);
        }
      }
      setIsLoading(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [todoId]);

  /** Resolves to true once the todo is stored. */
  const save = useCallback(
    async (payload: TodoPayload): Promise<boolean> => {
      const { error: writeError } =
        todoId === undefined
          ? await supabase.from('todos').insert({ ...payload, opened_at: new Date().toISOString() })
          : await supabase.from('todos').update(payload).eq('id', todoId);
      if (writeError) {
        setError(SAVE_ERROR);
        return false;
      }
      setError(null);
      return true;
    },
    [todoId],
  );

  /** Stores only the notes; resolves to true once stored. */
  const saveNotes = useCallback(
    async (notes: string): Promise<boolean> => {
      if (todoId === undefined) return false;
      const { error: writeError } = await supabase
        .from('todos')
        .update({ notes: notes.trim() || null })
        .eq('id', todoId);
      setError(writeError ? SAVE_ERROR : null);
      return !writeError;
    },
    [todoId],
  );

  const remove = useCallback(async (): Promise<boolean> => {
    if (todoId === undefined) return false;
    const { error: deleteError } = await supabase.from('todos').delete().eq('id', todoId);
    if (deleteError) {
      setError(SAVE_ERROR);
      return false;
    }
    return true;
  }, [todoId]);

  return { todo, isLoading, error, save, saveNotes, remove };
}
