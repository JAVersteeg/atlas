import { useCallback, useEffect, useState } from 'react';

import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

export type MailMessage = Database['public']['Tables']['mail_messages']['Row'];

const LOAD_ERROR = 'Bericht laden mislukt. Controleer je verbinding.';

/** One whole message, bodies included. */
export function useMailMessage(messageId: string) {
  const [message, setMessage] = useState<MailMessage | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void supabase
      .from('mail_messages')
      .select('*')
      .eq('id', messageId)
      .maybeSingle()
      .then(({ data, error: loadError }) => {
        if (cancelled) return;
        if (loadError) setError(LOAD_ERROR);
        else setMessage(data);
        setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [messageId]);

  const setFlags = useCallback((flags: string[]) => {
    setMessage((previous) => (previous ? { ...previous, flags } : previous));
  }, []);

  return { message, isLoading, error, setFlags };
}
