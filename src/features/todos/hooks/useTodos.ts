import { subDays } from 'date-fns';
import { useCallback, useEffect, useState } from 'react';

import type { Todo, TodoPayload } from '@/features/todos/todoForm';
import { supabase } from '@/lib/supabase';

/** Completed todos stay visible this many days. */
const COMPLETED_DAYS = 7;

const LOAD_ERROR = "Todo's laden mislukt. Controleer je verbinding.";
const SAVE_ERROR = 'Opslaan mislukt. Probeer het opnieuw.';

function fetchTodos() {
  const since = subDays(new Date(), COMPLETED_DAYS).toISOString();
  return supabase.from('todos').select('*').or(`completed_at.is.null,completed_at.gte.${since}`);
}

/** The open todos plus the recently completed ones; checking one off is optimistic. */
export function useTodos() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const apply = useCallback((result: Awaited<ReturnType<typeof fetchTodos>>) => {
    if (result.error) {
      setError(LOAD_ERROR);
    } else {
      setTodos(result.data);
      setError(null);
    }
    setIsLoading(false);
  }, []);

  const reload = useCallback(async () => apply(await fetchTodos()), [apply]);

  useEffect(() => {
    let cancelled = false;
    void fetchTodos().then((result) => {
      if (!cancelled) apply(result);
    });
    return () => {
      cancelled = true;
    };
  }, [apply]);

  /** Checks a todo off, or back on; rolls back on failure. */
  const setDone = useCallback(async (todoId: string, done: boolean) => {
    const completedAt = done ? new Date().toISOString() : null;
    let previous: string | null = null;
    setTodos((current) =>
      current.map((todo) => {
        if (todo.id !== todoId) return todo;
        previous = todo.completed_at;
        return { ...todo, completed_at: completedAt };
      }),
    );
    setError(null);

    // Done todos need no reminder any more; the database keeps it only while the todo is open.
    const { error: updateError } = await supabase
      .from('todos')
      .update(done ? { completed_at: completedAt, remind_at: null } : { completed_at: null })
      .eq('id', todoId);
    if (updateError) {
      setTodos((current) =>
        current.map((todo) => (todo.id === todoId ? { ...todo, completed_at: previous } : todo)),
      );
      setError(SAVE_ERROR);
    }
  }, []);

  /** Resolves to true once the todo is stored. */
  const addTodo = useCallback(async (payload: TodoPayload): Promise<boolean> => {
    const { data, error: insertError } = await supabase
      .from('todos')
      .insert(payload)
      .select()
      .single();
    if (insertError) {
      setError(SAVE_ERROR);
      return false;
    }
    setTodos((current) => [...current, data]);
    setError(null);
    return true;
  }, []);

  return { todos, isLoading, error, reload, setDone, addTodo };
}
