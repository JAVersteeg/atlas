import { useCallback, useEffect, useState } from 'react';

import { supabase } from '@/lib/supabase';

const LOAD_ERROR = 'Backlog laden mislukt. Controleer je verbinding.';

/** The backlog's text; null until it is loaded, so an empty page never overwrites it. */
export function useBacklog() {
  const [body, setBody] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void supabase
      .from('backlog')
      .select('body')
      .eq('id', true)
      .single()
      .then(({ data, error: loadError }) => {
        if (cancelled) return;
        if (loadError) setError(LOAD_ERROR);
        else setBody(data.body);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /** Resolves to true once the text is stored. */
  const save = useCallback(async (text: string): Promise<boolean> => {
    const { error: saveError } = await supabase
      .from('backlog')
      .upsert({ id: true, body: text.trim() ? text : '' });
    return !saveError;
  }, []);

  return { body, error, save };
}
