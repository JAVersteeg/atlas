import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';

import { folderTree } from '@/features/email/mailFormat';
import { supabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

export type MailFolder = Pick<
  Database['public']['Tables']['mail_folders']['Row'],
  'id' | 'path' | 'hidden' | 'backfill_before_uid' | 'last_error'
> & {
  /** How deep it sits: 0 at the top, 1 for a subfolder of Postvak IN. */
  depth: number;
};

const LOAD_ERROR = 'Mappen laden mislukt. Controleer je verbinding.';

/** The synced mail folders and their unread counts; refreshed whenever the screen comes into focus. */
export function useMailFolders() {
  const [folders, setFolders] = useState<MailFolder[]>([]);
  const [unread, setUnread] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  /** Reloads the unread counts; the menu calls this when it opens, as reading changes them. */
  const refreshUnread = useCallback(async () => {
    const { data, error: countError } = await supabase
      .from('mail_unread_counts')
      .select('folder_id, unread');
    if (countError) return;
    setUnread(Object.fromEntries(data.map((row) => [row.folder_id, row.unread])));
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      void refreshUnread();
      void supabase
        .from('mail_folders')
        .select('id, path, hidden, backfill_before_uid, last_error')
        .eq('sync_enabled', true)
        .then(({ data, error: loadError }) => {
          if (cancelled) return;
          if (loadError) {
            setError(LOAD_ERROR);
          } else {
            setFolders(folderTree(data));
            setError(null);
          }
          setIsLoading(false);
        });
      return () => {
        cancelled = true;
      };
    }, [refreshUnread]),
  );

  /** Hides a folder from the folder menu or shows it again; the menu changes at once. */
  const setHidden = useCallback(async (folderId: string, hidden: boolean): Promise<boolean> => {
    const apply = (value: boolean) =>
      setFolders((previous) =>
        previous.map((f) => (f.id === folderId ? { ...f, hidden: value } : f)),
      );
    apply(hidden);
    const { error: updateError } = await supabase
      .from('mail_folders')
      .update({ hidden })
      .eq('id', folderId);
    if (updateError) apply(!hidden);
    return !updateError;
  }, []);

  return { folders, unread, isLoading, error, setHidden, refreshUnread };
}
