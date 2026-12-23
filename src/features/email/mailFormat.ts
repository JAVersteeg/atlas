import { format, subDays } from 'date-fns';
import { nl } from 'date-fns/locale';

import { capitalize, fromDayKey, toDayKey } from '@/lib/days';
import type { MailAddress } from '@/types/database';

const SPECIAL_LABELS: Record<string, string> = {
  INBOX: 'Postvak IN',
  Sent: 'Verzonden',
  Drafts: 'Concepten',
  Archive: 'Archief',
  Trash: 'Prullenbak',
};
const FOLDER_ORDER = ['INBOX', 'Sent', 'Drafts', 'Archive'];

// The server separates a folder from its parent with a dot: `INBOX.Nieuwsbrieven`.
const SEPARATOR = '.';

/** "Postvak IN", "Verzonden", or the folder's own name without the `INBOX.` prefix. */
export function folderLabel(path: string): string {
  if (SPECIAL_LABELS[path]) return SPECIAL_LABELS[path];
  const own = path.replace(/^INBOX\./, '');
  // A deeper subfolder shows only its own name; the indent shows where it belongs.
  return path.startsWith('INBOX.') ? own.slice(own.lastIndexOf(SEPARATOR) + 1) : own;
}

/** The path of the folder this one sits in, when that folder is among `paths`. */
function parentPath(path: string, paths: ReadonlySet<string>): string | null {
  const cut = path.lastIndexOf(SEPARATOR);
  if (cut <= 0) return null;
  const parent = path.slice(0, cut);
  return paths.has(parent) ? parent : null;
}

/**
 * The folders as a tree flattened to a list with each folder's depth: the usual folders first in
 * a fixed order, then the rest alphabetically, and every subfolder right under its parent.
 */
export function folderTree<T extends { path: string }>(folders: T[]): (T & { depth: number })[] {
  const paths = new Set(folders.map((f) => f.path));
  const rank = (path: string) => {
    const index = FOLDER_ORDER.indexOf(path);
    return index === -1 ? FOLDER_ORDER.length : index;
  };
  const byOrder = (a: T, b: T) =>
    rank(a.path) - rank(b.path) || folderLabel(a.path).localeCompare(folderLabel(b.path), 'nl');

  const children = new Map<string | null, T[]>();
  for (const folder of folders) {
    const parent = parentPath(folder.path, paths);
    children.set(parent, [...(children.get(parent) ?? []), folder]);
  }

  const out: (T & { depth: number })[] = [];
  const walk = (parent: string | null, depth: number) => {
    for (const folder of [...(children.get(parent) ?? [])].sort(byOrder)) {
      out.push({ ...folder, depth });
      walk(folder.path, depth + 1);
    }
  };
  walk(null, 0);
  return out;
}

export const SEEN = String.raw`\Seen`;
export const FLAGGED = String.raw`\Flagged`;

export function isUnread(flags: string[]): boolean {
  return !flags.includes(SEEN);
}

/** A sender as shown in a list: the name, else the address. */
export function senderLabel(name: string | null, address: string | null): string {
  return name?.trim() || address || 'Onbekende afzender';
}

/** The form a sender's address is stored in for VIPs: trimmed and lower-case. */
export function senderKey(address: string): string {
  return address.trim().toLowerCase();
}

export function addressLabel({ name, address }: MailAddress): string {
  return name.trim() ? `${name.trim()} <${address}>` : address;
}

/** "09:41" */
export function mailTime(sentAt: string): string {
  return format(new Date(sentAt), 'HH:mm');
}

export type MailPeriod = 'Vandaag' | 'Gisteren' | 'Ouder';

/** The heading a message falls under. A sender's clock running ahead still counts as today. */
export function mailPeriod(sentAt: string, today: string): MailPeriod {
  const day = toDayKey(new Date(sentAt));
  if (day >= today) return 'Vandaag';
  return day === toDayKey(subDays(fromDayKey(today), 1)) ? 'Gisteren' : 'Ouder';
}

/** Messages, already newest first, split under their headings. */
export function groupMailByPeriod<T extends { sent_at: string }>(
  messages: readonly T[],
  today: string,
): { period: MailPeriod; messages: T[] }[] {
  const groups: { period: MailPeriod; messages: T[] }[] = [];
  for (const message of messages) {
    const period = mailPeriod(message.sent_at, today);
    const last = groups[groups.length - 1];
    if (last?.period === period) last.messages.push(message);
    else groups.push({ period, messages: [message] });
  }
  return groups;
}

/** "20 dec." for an older message, with the year when it isn't this year's. */
export function mailDate(sentAt: string, today: string): string {
  const date = new Date(sentAt);
  const pattern = toDayKey(date).slice(0, 4) === today.slice(0, 4) ? 'd MMM' : 'd MMM yyyy';
  return format(date, pattern, { locale: nl });
}

export function fullDate(sentAt: string): string {
  return capitalize(format(new Date(sentAt), 'EEEE d MMMM yyyy, HH:mm', { locale: nl }));
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  euro: '€',
  hellip: '…',
  ndash: '–',
  mdash: '—',
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, body: string) => {
    if (body.startsWith('#')) {
      const code =
        body[1].toLowerCase() === 'x' ? parseInt(body.slice(2), 16) : Number(body.slice(1));
      return Number.isInteger(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : match;
    }
    return ENTITIES[body.toLowerCase()] ?? match;
  });
}

/** Readable plain text from an HTML mail: blocks become lines, tags and styles disappear. */
export function htmlToText(html: string): string {
  const text = html
    .replace(/<(head|style|script)[\s\S]*?<\/\1>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|tr|li|h[1-6]|table|blockquote)>/gi, '\n')
    .replace(/<[^>]+>/g, '');
  return decodeEntities(text)
    .replace(/[ \t ]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** The body to read: the plain-text part, else the HTML part as text. */
export function bodyText(text: string | null, html: string | null): string {
  if (text?.trim()) return text.trim();
  return html ? htmlToText(html) : '';
}
