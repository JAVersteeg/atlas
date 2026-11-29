import { useCallback, useEffect, useState } from 'react';

import { supabase } from '@/lib/supabase';

function fetchSettings() {
  return supabase
    .from('todo_settings')
    .select('all_is_favorite, last_list_id')
    .eq('id', true)
    .maybeSingle();
}

/** Todo settings: whether "Alles" is a favourite, and the list the picker was left on (null: Alles). */
export function useTodoSettings() {
  const [allIsFavorite, setAllIsFavorite] = useState(false);
  const [lastListId, setLastListId] = useState<string | null>(null);

  const apply = useCallback((result: Awaited<ReturnType<typeof fetchSettings>>) => {
    if (result.error || !result.data) return;
    setAllIsFavorite(result.data.all_is_favorite);
    setLastListId(result.data.last_list_id);
  }, []);

  const reload = useCallback(async () => apply(await fetchSettings()), [apply]);

  useEffect(() => {
    let cancelled = false;
    void fetchSettings().then((result) => {
      if (!cancelled) apply(result);
    });
    return () => {
      cancelled = true;
    };
  }, [apply]);

  const setAllFavorite = useCallback(async (isFavorite: boolean): Promise<boolean> => {
    const { error } = await supabase
      .from('todo_settings')
      .update({ all_is_favorite: isFavorite })
      .eq('id', true);
    if (error) return false;
    setAllIsFavorite(isFavorite);
    return true;
  }, []);

  /** Remembers the picked list; the screen switches at once, the save follows. */
  const selectList = useCallback(async (listId: string | null): Promise<boolean> => {
    setLastListId(listId);
    const { error } = await supabase
      .from('todo_settings')
      .update({ last_list_id: listId })
      .eq('id', true);
    return !error;
  }, []);

  return { allIsFavorite, lastListId, reload, setAllFavorite, selectList };
}
