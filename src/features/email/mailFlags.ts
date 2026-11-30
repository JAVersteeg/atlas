import { FLAGGED, SEEN } from '@/features/email/mailFormat';

export type MailAction =
  | { action: 'mark_read' | 'mark_unread' | 'flag' | 'unflag' | 'archive' | 'delete' }
  | { action: 'move'; folderId: string };

/** The flags after setting or clearing one. */
export function withFlag(flags: string[], flag: string, on: boolean): string[] {
  const rest = flags.filter((f) => f !== flag);
  return on ? [...rest, flag] : rest;
}

/** What an action does to a message's flags; null when it takes the message out of its folder. */
export function flagsAfter(change: MailAction, flags: string[]): string[] | null {
  switch (change.action) {
    case 'mark_read':
      return withFlag(flags, SEEN, true);
    case 'mark_unread':
      return withFlag(flags, SEEN, false);
    case 'flag':
      return withFlag(flags, FLAGGED, true);
    case 'unflag':
      return withFlag(flags, FLAGGED, false);
    default:
      return null;
  }
}
