import { useCallback, useEffect, useState } from 'react';

import { buildPayload, emptyForm } from '@/features/todos/todoForm';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

export type TodoSuggestion = Database['public']['Tables']['todo_suggestions']['Row'];

const LOAD_ERROR = 'Suggesties laden mislukt. Controleer je verbinding.';
const SAVE_ERROR = 'Opslaan mislukt. Probeer het opnieuw.';

function fetchSuggestions() {
  return supabase
    .from('todo_suggestions')
    .select('*')
    .eq('status', 'open')
    .order('created_at', { ascending: false });
}

/** The todos the mail sync suggests, open ones only; accept makes the todo, dismiss drops it. */
export function useTodoSuggestions() {
  const [suggestions, setSuggestions] = useState<TodoSuggestion[]>([]);
  const [error, setError] = useState<string | null>(null);

  const apply = useCallback((result: Awaited<ReturnType<typeof fetchSuggestions>>) => {
    if (result.error) {
      setError(LOAD_ERROR);
    } else {
      setSuggestions(result.data);
      setError(null);
    }
  }, []);

  const reload = useCallback(async () => apply(await fetchSuggestions()), [apply]);

  useEffect(() => {
    let cancelled = false;
    void fetchSuggestions().then((result) => {
      if (!cancelled) apply(result);
    });
    return () => {
      cancelled = true;
    };
  }, [apply]);

  const resolve = useCallback(
    async (id: string, change: { status: 'accepted' | 'dismissed'; todo_id?: string }) => {
      const { error: updateError } = await supabase
        .from('todo_suggestions')
        .update({ ...change, resolved_at: new Date().toISOString() })
        .eq('id', id);
      return !updateError;
    },
    [],
  );

  /** Makes a todo of the suggestion in a list. Resolves to true once it is stored. */
  const accept = useCallback(
    async (suggestion: TodoSuggestion, listId: string | null): Promise<boolean> => {
      const result = buildPayload({
        ...emptyForm(listId),
        title: suggestion.title,
        notes: suggestion.sender ? `Van: ${suggestion.sender}` : '',
      });
      if (!result.ok) {
        setError(result.error);
        return false;
      }
      const { data, error: insertError } = await supabase
        .from('todos')
        .insert({ ...result.payload, opened_at: new Date().toISOString() })
        .select('id')
        .single();
      if (insertError) {
        setError(SAVE_ERROR);
        return false;
      }
      // The todo exists now, so the suggestion leaves the list even if marking it fails.
      setSuggestions((current) => current.filter((s) => s.id !== suggestion.id));
      if (!(await resolve(suggestion.id, { status: 'accepted', todo_id: data.id }))) {
        setError(SAVE_ERROR);
      }
      return true;
    },
    [resolve],
  );

  /** Drops a suggestion; it comes back if the server refuses. */
  const dismiss = useCallback(
    async (suggestion: TodoSuggestion) => {
      setSuggestions((current) => current.filter((s) => s.id !== suggestion.id));
      if (await resolve(suggestion.id, { status: 'dismissed' })) return;
      setSuggestions((current) => [suggestion, ...current]);
      setError(SAVE_ERROR);
    },
    [resolve],
  );

  return { suggestions, error, reload, accept, dismiss };
}
