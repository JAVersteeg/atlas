import { useCallback, useEffect, useRef } from 'react';

import type { MailMessage } from '@/features/email/hooks/useMailMessage';
import { hiddenMessageIds, runMailAction } from '@/features/email/mailActions';
import { flagsAfter, type MailAction } from '@/features/email/mailFlags';
import { FLAGGED, isUnread } from '@/features/email/mailFormat';
import { showNotice } from '@/lib/notice';

interface UseMessageActionsOptions {
  message: MailMessage | null;
  setFlags: (flags: string[]) => void;
  /** Called at once after an action that takes the message out of this view. */
  onLeave: () => void;
}

/**
 * The actions on an open message. The screen changes first and the server is asked after; a flag
 * change is undone if the server refuses. Opening an unread message marks it read.
 */
export function useMessageActions({ message, setFlags, onLeave }: UseMessageActionsOptions) {
  const markedRead = useRef(false);
  const messageId = message?.id;
  const flags = message?.flags;

  // Opening an unread message reads it, once; if the server refuses it goes back to unread.
  useEffect(() => {
    if (!messageId || !flags || markedRead.current || !isUnread(flags)) return;
    markedRead.current = true;
    const read: MailAction = { action: 'mark_read' };
    setFlags(flagsAfter(read, flags) ?? flags);
    void runMailAction([messageId], read).then((ok) => {
      if (!ok) setFlags(flags);
    });
  }, [messageId, flags, setFlags]);

  const act = useCallback(
    (change: MailAction) => {
      if (!messageId || !flags) return;
      const after = flagsAfter(change, flags);
      if (after) {
        setFlags(after);
      } else {
        // Leaving: the list that comes back into view must not show the message while the
        // server is still working on it.
        hiddenMessageIds.add(messageId);
        onLeave();
      }
      void runMailAction([messageId], change).then((ok) => {
        hiddenMessageIds.delete(messageId);
        if (ok) return;
        if (after) {
          setFlags(flags);
          showNotice({ title: 'Actie mislukt', body: 'Probeer het opnieuw.' });
        } else {
          showNotice({
            title: 'Actie mislukt',
            body: 'Het bericht staat nog in de map. Probeer het opnieuw.',
          });
        }
      });
    },
    [messageId, flags, setFlags, onLeave],
  );

  return {
    toggleFlag: () => act({ action: flags?.includes(FLAGGED) ? 'unflag' : 'flag' }),
    markUnread: () => act({ action: 'mark_unread' }),
    archive: () => act({ action: 'archive' }),
    remove: () => act({ action: 'delete' }),
    moveTo: (folderId: string) => act({ action: 'move', folderId }),
  };
}
