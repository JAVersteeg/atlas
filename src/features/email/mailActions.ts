import type { MailAction } from '@/features/email/mailFlags';
import { supabase } from '@/lib/supabase';

/** Asks the mail-action Edge Function to change messages on the mail server. True when it did. */
export async function runMailAction(messageIds: string[], change: MailAction): Promise<boolean> {
  const { error } = await supabase.functions.invoke('mail-action', {
    body: { messageIds, ...change },
  });
  return error === null;
}

/**
 * Messages already gone from the screen whose change has not reached the server yet. A list that
 * reloads in the meantime leaves them out, so they do not flash back.
 */
export const hiddenMessageIds = new Set<string>();
