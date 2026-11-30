import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';

import { FLAGGED, SEEN } from '@/features/email/mailFormat';
import { supabase } from '@/lib/supabase';

export interface FlaggedMail {
  id: string;
  subject: string;
  from_name: string | null;
  from_address: string | null;
}

const FLAGGED_LIMIT = 3;

// PostgREST array literal: a backslash inside a quoted element is escaped.
const arrayOf = (flag: string) => `{"${flag.replace(/\\/g, '\\\\')}"}`;

/** The inbox at a glance: flagged messages, and how many are unread. Reloads on focus. */
export function useMailSummary() {
  const [flagged, setFlagged] = useState<FlaggedMail[]>([]);
  const [unread, setUnread] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  useFocusEffect(
    useCallback(() => {
      const request = ++latest.current;
      void (async () => {
        const { data: inbox, error: folderError } = await supabase
          .from('mail_folders')
          .select('id')
          .eq('path', 'INBOX')
          .maybeSingle();
        if (request !== latest.current) return;
        if (folderError) {
          setError('E-mail laden mislukt.');
          return;
        }
        if (!inbox) {
          setFlagged([]);
          setUnread(0);
          return;
        }
        const [flaggedResult, unreadResult] = await Promise.all([
          supabase
            .from('mail_messages')
            .select('id, subject, from_name, from_address')
            .eq('folder_id', inbox.id)
            .contains('flags', arrayOf(FLAGGED))
            .order('sent_at', { ascending: false })
            .limit(FLAGGED_LIMIT),
          supabase
            .from('mail_messages')
            .select('id', { count: 'exact', head: true })
            .eq('folder_id', inbox.id)
            .not('flags', 'cs', arrayOf(SEEN)),
        ]);
        if (request !== latest.current) return;
        if (flaggedResult.error || unreadResult.error) {
          setError('E-mail laden mislukt.');
          return;
        }
        setFlagged(flaggedResult.data);
        setUnread(unreadResult.count ?? 0);
        setError(null);
      })();
    }, []),
  );

  return { flagged, unread, error };
}
