import type { MailAction } from '@/features/email/mailFlags';
import { supabase } from '@/lib/supabase';

/** Asks the mail-action Edge Function to change messages on the mail server. True when it did. */
export async function runMailAction(messageIds: string[], change: MailAction): Promise<boolean> {
  const { error } = await supabase.functions.invoke('mail-action', {
    body: { messageIds, ...change },
  });
  return error === null;
}

// The server's quick run stops after 20 s; this is a little more.
const SYNC_TIMEOUT_MS = 25_000;

/**
 * Asks the sync-mail Edge Function to fetch new mail now instead of at the next cron run. True when
 * it ran or another run was already busy; false when the server could not be reached.
 */
export async function syncMailNow(): Promise<boolean> {
  const { error } = await supabase.functions.invoke('sync-mail', {
    body: { mode: 'new' },
    timeout: SYNC_TIMEOUT_MS,
  });
  return error === null;
}

/**
 * Messages already gone from the screen whose change has not reached the server yet. A list that
 * reloads in the meantime leaves them out, so they do not flash back.
 */
export const hiddenMessageIds = new Set<string>();
