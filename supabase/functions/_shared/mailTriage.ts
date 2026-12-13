// What the mail sync decides about a new message. Pure (no Deno or Supabase imports), so the unit
// tests can run it in plain Node.

export type MailClass = 'personal' | 'bulk' | 'automated';

/** The part of a stored message that triage looks at. */
export interface TriageMessage {
  id: string;
  thread_key: string;
  subject: string;
  from_name: string | null;
  from_address: string | null;
  flags: string[];
  class: MailClass | null;
}

const BULK_PRECEDENCE = new Set(['bulk', 'list', 'junk']);
const AUTOMATED_SENDER =
  /^(no-?reply|do-?not-?reply|mailer-daemon|postmaster|bounces?)([+._-].*)?$/i;
const SEEN = String.raw`\Seen`;
const DRAFT = String.raw`\Draft`;
const DELETED = String.raw`\Deleted`;

/** The form an address is compared and stored in. */
export function normalizeAddress(address: string): string {
  return address.trim().toLowerCase();
}

/**
 * Mailing lists and newsletters carry list headers; machines announce themselves with
 * `Auto-Submitted` or a no-reply sender. Everything else is a person.
 */
export function classifyMail(
  headers: Record<string, string>,
  fromAddress: string | null,
): MailClass {
  const precedence = (headers['precedence'] ?? '').trim().toLowerCase();
  if ('list-id' in headers || 'list-unsubscribe' in headers || BULK_PRECEDENCE.has(precedence)) {
    return 'bulk';
  }
  const autoSubmitted = (headers['auto-submitted'] ?? '').trim().toLowerCase();
  const localPart = (fromAddress ?? '').split('@')[0];
  if ((autoSubmitted !== '' && autoSubmitted !== 'no') || AUTOMATED_SENDER.test(localPart)) {
    return 'automated';
  }
  return 'personal';
}

/**
 * The new messages worth an alert: unread, from a VIP sender, written by a person (a VIP's
 * newsletter is not), and not sent by the mailbox owner.
 */
export function pickImportant<T extends TriageMessage>(
  messages: T[],
  vips: ReadonlySet<string>,
  ownAddress: string | undefined,
): T[] {
  const own = ownAddress ? normalizeAddress(ownAddress) : null;
  return messages.filter((message) => {
    if (!message.from_address) return false;
    const sender = normalizeAddress(message.from_address);
    if (sender === own || !vips.has(sender)) return false;
    if (message.class === 'bulk' || message.class === 'automated') return false;
    return ![SEEN, DRAFT, DELETED].some((flag) => message.flags.includes(flag));
  });
}

function senderLabel(message: TriageMessage): string {
  return message.from_name?.trim() || message.from_address || 'Onbekende afzender';
}

/** The push for a run of important messages: one message in full, several as a count. */
export function pushFor(messages: TriageMessage[]): {
  title: string;
  body: string;
  data: Record<string, unknown>;
} {
  if (messages.length === 1) {
    const [message] = messages;
    return {
      title: senderLabel(message),
      body: message.subject.trim() || '(geen onderwerp)',
      data: { messageId: message.id },
    };
  }
  const senders = [...new Set(messages.map(senderLabel))];
  return {
    title: `${messages.length} belangrijke e-mails`,
    body: senders.join(', '),
    data: { tab: 'mail' },
  };
}

/** The todo a message suggests: answer it. */
export function suggestionTitle(message: TriageMessage): string {
  const subject = message.subject.replace(/^((re|fw|fwd|aw|antw|doorgest)\s*:\s*)+/i, '').trim();
  return subject ? `Reageren op: ${subject}` : `Reageren op mail van ${senderLabel(message)}`;
}

/** The push when no mail came in for a day: the sync itself is probably broken. */
export const STALE_SYNC_PUSH = {
  title: 'E-mail synchroniseert niet meer',
  body: 'Er is al meer dan 24 uur geen mail binnengekomen. Controleer de server en het wachtwoord.',
};

/** True when the newest successful sync is older than `afterMs` and not yet alerted about. */
export function syncIsStale(
  latestSyncAt: number,
  alertedAt: number | null,
  now: number,
  afterMs: number,
): boolean {
  if (now - latestSyncAt < afterMs) return false;
  // One alert per outage: a later successful sync re-arms it.
  return alertedAt === null || alertedAt <= latestSyncAt;
}
