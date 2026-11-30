import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';

import { hiddenMessageIds, runMailAction } from '@/features/email/mailActions';
import { flagsAfter, type MailAction } from '@/features/email/mailFlags';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

type MailMessage = Database['public']['Tables']['mail_messages']['Row'];

/** A message as listed: everything but the bodies. */
export type MailListItem = Pick<
  MailMessage,
  | 'id'
  | 'subject'
  | 'from_name'
  | 'from_address'
  | 'sent_at'
  | 'flags'
  | 'snippet'
  | 'has_attachments'
>;

function visible(items: MailListItem[]): MailListItem[] {
  return items.filter((item) => !hiddenMessageIds.has(item.id));
}

const PAGE_SIZE = 40;
const LOAD_ERROR = 'E-mail laden mislukt. Controleer je verbinding.';

function fetchPage(folderId: string, offset: number) {
  return supabase
    .from('mail_messages')
    .select('id, subject, from_name, from_address, sent_at, flags, snippet, has_attachments')
    .eq('folder_id', folderId)
    .order('sent_at', { ascending: false })
    .order('uid', { ascending: false })
    .range(offset, offset + PAGE_SIZE - 1);
}

/**
 * One folder's messages, newest first, a page at a time. The first page reloads whenever the
 * screen comes into focus, so new mail shows up. Mount it with `key={folderId}` per folder.
 */
export function useMailMessages(folderId: string) {
  const [messages, setMessages] = useState<MailListItem[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Ignores the answer of a request that a newer one has replaced.
  const latest = useRef(0);

  useFocusEffect(
    useCallback(() => {
      const request = ++latest.current;
      void fetchPage(folderId, 0).then(({ data, error: loadError }) => {
        if (request !== latest.current) return;
        if (loadError) {
          setError(LOAD_ERROR);
        } else {
          setMessages(visible(data));
          setHasMore(data.length === PAGE_SIZE);
          setError(null);
        }
        setIsLoading(false);
      });
      return () => {
        latest.current++;
      };
    }, [folderId]),
  );

  const loadMore = useCallback(async () => {
    if (isLoadingMore) return;
    setIsLoadingMore(true);
    const request = ++latest.current;
    const { data, error: loadError } = await fetchPage(folderId, messages.length);
    if (request === latest.current) {
      if (loadError) {
        setError(LOAD_ERROR);
      } else {
        setMessages((previous) => [...previous, ...visible(data)]);
        setHasMore(data.length === PAGE_SIZE);
        setError(null);
      }
    }
    setIsLoadingMore(false);
  }, [folderId, isLoadingMore, messages.length]);

  /**
   * Does an action on a message: the list changes at once, then the server is asked. If the server
   * refuses, the list goes back to how it was.
   */
  const perform = useCallback(async (message: MailListItem, change: MailAction) => {
    const flags = flagsAfter(change, message.flags);
    if (flags) {
      setMessages((previous) => previous.map((m) => (m.id === message.id ? { ...m, flags } : m)));
    } else {
      hiddenMessageIds.add(message.id);
      setMessages((previous) => previous.filter((m) => m.id !== message.id));
    }

    const ok = await runMailAction([message.id], change);
    hiddenMessageIds.delete(message.id);
    if (ok) return;

    if (flags) {
      setMessages((previous) =>
        previous.map((m) => (m.id === message.id ? { ...m, flags: message.flags } : m)),
      );
    } else {
      setMessages((previous) =>
        previous.some((m) => m.id === message.id)
          ? previous
          : [...previous, message].sort((a, b) => Date.parse(b.sent_at) - Date.parse(a.sent_at)),
      );
    }
    Alert.alert('Actie mislukt', 'Het bericht is teruggezet. Probeer het opnieuw.');
  }, []);

  return { messages, hasMore, isLoading, isLoadingMore, error, loadMore, perform };
}
