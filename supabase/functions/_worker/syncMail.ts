// Mirrors the IMAP mailbox into mail_messages. It runs in the mail-sync container (current Deno):
// downloading messages stalls in the Edge Runtime, whose Deno 2.1.4 is too old. The `sync-mail`
// Edge function forwards pg_cron's call and the app's pull-to-refresh to it.
// Per folder: new mail first, then a resumable newest-first backfill, within a time budget.
// New Postvak IN mail is also triaged: unread mail from a VIP sender is flagged, pushed and
// suggested as a todo. Imported (backfilled) mail never is.
// A request with `{ "mode": "new" }` is a short run that only fetches new mail. One run at a
// time, so the cron run and a pull-to-refresh never overlap.
import { Buffer } from 'node:buffer';
import type { ImapFlow } from 'npm:imapflow@1';
import { simpleParser } from 'npm:mailparser@3';
import { createClient } from 'npm:@supabase/supabase-js@2';

import { createImapClient } from '../_shared/imap.ts';
import {
  classifyMail,
  type MailClass,
  normalizeAddress,
  pickImportant,
  pushFor,
  STALE_SYNC_PUSH,
  suggestionTitle,
  syncIsStale,
  type TriageMessage,
} from '../_shared/mailTriage.ts';
import { pushToDevices } from '../_shared/push.ts';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

const BUDGET_MS = 45_000;
const QUICK_BUDGET_MS = 20_000;
// Longer than the longest run; a crashed run's lock runs out by itself.
const LOCK_MS = 2 * 60_000;
const BATCH = 25;
const MAX_SOURCE_BYTES = 8_000_000;
// Sources are held in memory while they are parsed, so they are fetched in chunks of this size.
const SOURCE_CHUNK_BYTES = 10_000_000;
const MAX_BODY_CHARS = 500_000;
const RECONCILE_EVERY_MS = 10 * 60_000;
const SKIPPED_FOLDERS = new Set(['\\Junk', '\\Trash']);
const STALE_AFTER_MS = 24 * 60 * 60_000;
const FLAGGED = '\\Flagged';

interface Folder {
  id: string;
  path: string;
  special_use: string | null;
  uidvalidity: number | null;
  last_uid: number;
  backfill_before_uid: number | null;
  reconciled_at: string | null;
}

interface Address {
  name: string;
  address: string;
}

/** One sync run: the request body may say `{ "mode": "new" }` for a quick run. */
export async function handleSync(request: Request): Promise<Response> {
  const body = await request.json().catch(() => null);
  const quick = body?.mode === 'new';

  try {
    if (!(await acquireLock())) return Response.json({ ok: true, skipped: true });
  } catch (e) {
    return Response.json({ error: message(e) }, { status: 500 });
  }

  const deadline = Date.now() + (quick ? QUICK_BUDGET_MS : BUDGET_MS);
  // Before connecting, so a mail server that is down still gets noticed.
  await alertIfStale().catch((e) => console.error('Stale-sync check failed:', message(e)));
  const client = createImapClient();

  try {
    await client.connect();
    await refreshFolders(client);
    const { data: folders, error } = await supabase
      .from('mail_folders')
      .select('id, path, special_use, uidvalidity, last_uid, backfill_before_uid, reconciled_at')
      .eq('sync_enabled', true)
      .order('synced_at', { ascending: true, nullsFirst: true });
    if (error) throw new Error(error.message);

    for (const folder of folders) {
      if (Date.now() >= deadline) break;
      try {
        const important: TriageMessage[] = [];
        await syncFolder(client, folder, deadline, quick, important);
        // The mirror is complete; failing to flag only costs the flag.
        const flagError = await flagOnServer(client, folder, important).then(
          () => null,
          (e) => message(e),
        );
        await supabase
          .from('mail_folders')
          .update({ synced_at: new Date().toISOString(), last_error: flagError })
          .eq('id', folder.id);
      } catch (e) {
        await supabase
          .from('mail_folders')
          .update({ last_error: message(e) })
          .eq('id', folder.id);
      }
    }
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ error: message(e) }, { status: 500 });
  } finally {
    await client.logout().catch(() => {});
    await releaseLock().catch((e) => console.error('Releasing the sync lock failed:', message(e)));
  }
}

function message(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

/** Takes the sync lock; false when another run holds it. One UPDATE, so two callers cannot both win. */
async function acquireLock(): Promise<boolean> {
  const now = new Date();
  const { data, error } = await supabase
    .from('mail_sync_state')
    .update({ locked_until: new Date(now.getTime() + LOCK_MS).toISOString() })
    .eq('id', true)
    .or(`locked_until.is.null,locked_until.lt.${now.toISOString()}`)
    .select('id');
  if (error) throw new Error(error.message);
  return data.length > 0;
}

async function releaseLock() {
  const { error } = await supabase
    .from('mail_sync_state')
    .update({ locked_until: null })
    .eq('id', true);
  if (error) throw new Error(error.message);
}

async function refreshFolders(client: ImapFlow) {
  const rows = (await client.list())
    .filter((f) => !f.flags.has('\\Noselect'))
    .map((f) => ({
      path: f.path,
      special_use: f.specialUse ?? null,
      // Only new folders get this default; later changes to sync_enabled are the owner's.
      sync_enabled: !SKIPPED_FOLDERS.has(f.specialUse ?? ''),
    }));
  // Existing rows must keep their sync_enabled, so insert only the missing paths.
  const { data: known, error } = await supabase.from('mail_folders').select('path');
  if (error) throw new Error(error.message);
  const have = new Set(known.map((k) => k.path));
  const fresh = rows.filter((r) => !have.has(r.path));
  if (fresh.length > 0) {
    const { error: insertError } = await supabase.from('mail_folders').insert(fresh);
    if (insertError) throw new Error(insertError.message);
  }
}

/**
 * Fills `important` with the new messages that need flagging once the folder is released. A
 * `quick` run stops after the new mail: no backfill and no reconcile.
 */
async function syncFolder(
  client: ImapFlow,
  folder: Folder,
  deadline: number,
  quick: boolean,
  important: TriageMessage[],
) {
  const lock = await client.getMailboxLock(folder.path, { readOnly: true });
  try {
    const box = client.mailbox as { uidValidity: bigint; uidNext: number };
    const uidValidity = Number(box.uidValidity);
    let { last_uid: lastUid, backfill_before_uid: backfillBefore } = folder;

    // A new UIDVALIDITY invalidates every stored UID: start the folder over.
    if (folder.uidvalidity !== null && folder.uidvalidity !== uidValidity) {
      const { error } = await supabase.from('mail_messages').delete().eq('folder_id', folder.id);
      if (error) throw new Error(error.message);
      lastUid = 0;
      backfillBefore = null;
    }
    // First sync: everything already there is backfilled newest-first, later mail is "new".
    if (backfillBefore === null) {
      lastUid = box.uidNext - 1;
      backfillBefore = box.uidNext;
    }
    await saveCursor(folder.id, {
      uidvalidity: uidValidity,
      last_uid: lastUid,
      backfill_before_uid: backfillBefore,
    });

    // New mail.
    if (box.uidNext - 1 > lastUid) {
      const fresh = (await client.search({ uid: `${lastUid + 1}:*` }, { uid: true })) || [];
      for (let i = 0; i < fresh.length && Date.now() < deadline; i += BATCH) {
        const batch = fresh.slice(i, i + BATCH);
        const stored = await storeBatch(client, folder.id, batch, true);
        important.push(...(await triage(folder, stored)));
        lastUid = batch[batch.length - 1];
        await saveCursor(folder.id, { last_uid: lastUid });
      }
    }

    if (quick) return;

    // Backfill, newest first.
    while (backfillBefore > 1 && Date.now() < deadline) {
      const older = (await client.search({ uid: `1:${backfillBefore - 1}` }, { uid: true })) || [];
      if (older.length === 0) {
        backfillBefore = 0;
        await saveCursor(folder.id, { backfill_before_uid: 0 });
        break;
      }
      const batch = older.slice(-BATCH);
      await storeBatch(client, folder.id, batch, false);
      backfillBefore = batch[0];
      await saveCursor(folder.id, { backfill_before_uid: backfillBefore });
    }
    if (backfillBefore === 1) await saveCursor(folder.id, { backfill_before_uid: 0 });

    // Flags changed or messages deleted elsewhere.
    const stale =
      !folder.reconciled_at || Date.now() - Date.parse(folder.reconciled_at) > RECONCILE_EVERY_MS;
    if (stale && Date.now() < deadline) await reconcile(client, folder.id);
  } finally {
    lock.release();
  }
}

async function saveCursor(id: string, cursor: Record<string, number>) {
  const { error } = await supabase.from('mail_folders').update(cursor).eq('id', id);
  if (error) throw new Error(error.message);
}

/** Stores the messages; for new mail (not backfill) it classifies them and returns what was stored. */
async function storeBatch(
  client: ImapFlow,
  folderId: string,
  uids: number[],
  isNew: boolean,
): Promise<TriageMessage[]> {
  // imapflow cannot run a command while a fetch is still streaming, so collect the metadata first.
  const metas = [];
  for await (const meta of client.fetch(
    uids.join(','),
    { uid: true, flags: true, size: true, internalDate: true, envelope: true },
    { uid: true },
  )) {
    metas.push(meta);
  }
  if (metas.length === 0) return [];
  const sources = await fetchSources(client, metas);
  const rows = [];
  for (const meta of metas) rows.push(await buildRow(folderId, meta, sources.get(meta.uid), isNew));
  const { error } = await supabase
    .from('mail_messages')
    .upsert(rows, { onConflict: 'folder_id,uid', ignoreDuplicates: true });
  if (error) throw new Error(error.message);
  if (!isNew) return [];

  // Read the batch back rather than trusting the upsert: after a failed run the rows already exist.
  const { data, error: readError } = await supabase
    .from('mail_messages')
    .select('id, thread_key, subject, from_name, from_address, flags, class')
    .eq('folder_id', folderId)
    .in(
      'uid',
      rows.map((r) => r.uid),
    );
  if (readError) throw new Error(readError.message);
  return data as TriageMessage[];
}

/**
 * The raw source of every message small enough to parse, one fetch per chunk instead of one per
 * message.
 */
async function fetchSources(
  client: ImapFlow,
  metas: { uid: number; size?: number }[],
): Promise<Map<number, Buffer>> {
  const sources = new Map<number, Buffer>();
  let chunk: number[] = [];
  let chunkBytes = 0;
  const flush = async () => {
    if (chunk.length === 0) return;
    for await (const m of client.fetch(
      chunk.join(','),
      { uid: true, source: true },
      { uid: true },
    )) {
      if (m.source) sources.set(m.uid, m.source);
    }
    chunk = [];
    chunkBytes = 0;
  };
  for (const meta of metas) {
    // Oversized messages keep their envelope only.
    const size = meta.size ?? 0;
    if (size > MAX_SOURCE_BYTES) continue;
    if (chunkBytes + size > SOURCE_CHUNK_BYTES) await flush();
    chunk.push(meta.uid);
    chunkBytes += size;
  }
  await flush();
  return sources;
}

// deno-lint-ignore no-explicit-any
async function buildRow(folderId: string, meta: any, source: Buffer | undefined, isNew: boolean) {
  const env = meta.envelope ?? {};
  const envFrom: Address | undefined = env.from?.[0];
  let row = {
    folder_id: folderId,
    uid: meta.uid as number,
    message_id: (env.messageId as string | undefined) ?? null,
    thread_key: threadKey(env.inReplyTo, undefined, env.messageId, env.subject),
    subject: clean(env.subject ?? ''),
    from_name: envFrom?.name ? clean(envFrom.name) : null,
    from_address: envFrom?.address ?? null,
    to_addrs: addresses(env.to),
    cc_addrs: addresses(env.cc),
    sent_at: new Date(env.date ?? meta.internalDate ?? Date.now()).toISOString(),
    flags: [...(meta.flags as Set<string>)],
    snippet: '',
    body_text: null as string | null,
    body_html: null as string | null,
    has_attachments: false,
    size: meta.size as number,
    headers: {} as Record<string, string>,
    class: null as MailClass | null,
  };
  // No source: an oversized message, which keeps its envelope only.
  if (!source) return row;
  const parsed = await simpleParser(source);
  const text = parsed.text ? clean(parsed.text).slice(0, MAX_BODY_CHARS) : null;
  const html = parsed.html ? clean(parsed.html).slice(0, MAX_BODY_CHARS) : null;
  const refs = ([] as string[]).concat(parsed.references ?? []);
  row = {
    ...row,
    message_id: parsed.messageId ?? row.message_id,
    thread_key: threadKey(
      parsed.inReplyTo,
      refs[0],
      parsed.messageId ?? env.messageId,
      parsed.subject,
    ),
    subject: clean(parsed.subject ?? row.subject),
    body_text: text,
    body_html: html,
    snippet: (text ?? stripTags(html ?? '')).replace(/\s+/g, ' ').trim().slice(0, 200),
    has_attachments: parsed.attachments.some((a) => !a.related),
    headers: pickHeaders(parsed.headers),
  };
  if (isNew) row.class = classifyMail(row.headers, row.from_address);
  return row;
}

function threadKey(
  inReplyTo: string | undefined,
  firstReference: string | undefined,
  messageId: string | undefined,
  subject: string | undefined,
): string {
  const key = firstReference || inReplyTo || messageId;
  if (key) return key;
  return `subject:${(subject ?? '')
    .replace(/^((re|fw|fwd|aw|antw):\s*)+/i, '')
    .trim()
    .toLowerCase()}`;
}

function addresses(list: Address[] | undefined): Address[] {
  return (list ?? [])
    .filter((a) => a.address)
    .map((a) => ({ name: clean(a.name ?? ''), address: a.address }));
}

// Postgres text cannot hold NUL.
function clean(s: string): string {
  return s.replaceAll('\u0000', '');
}

function stripTags(html: string): string {
  return html.replace(/<(style|script)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ');
}

const KEPT_HEADERS = ['list-id', 'list-unsubscribe', 'precedence', 'auto-submitted'];

function pickHeaders(headers: Map<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const name of KEPT_HEADERS) {
    const v = headers.get(name);
    if (v === undefined) continue;
    out[name] = clean(typeof v === 'string' ? v : JSON.stringify(v)).slice(0, 1000);
  }
  return out;
}

// Mirror deletions and flag changes made in other mail clients.
async function reconcile(client: ImapFlow, folderId: string) {
  const onServer = new Map<number, string[]>();
  for await (const m of client.fetch('1:*', { uid: true, flags: true }, { uid: true })) {
    onServer.set(m.uid, [...m.flags]);
  }
  const { data: stored, error } = await supabase
    .from('mail_messages')
    .select('id, uid, flags')
    .eq('folder_id', folderId);
  if (error) throw new Error(error.message);

  const gone = stored.filter((s) => !onServer.has(s.uid)).map((s) => s.id);
  if (gone.length > 0) {
    const { error: delError } = await supabase.from('mail_messages').delete().in('id', gone);
    if (delError) throw new Error(delError.message);
  }
  for (const s of stored) {
    const flags = onServer.get(s.uid);
    if (!flags || sameFlags(flags, s.flags)) continue;
    const { error: upError } = await supabase
      .from('mail_messages')
      .update({ flags })
      .eq('id', s.id);
    if (upError) throw new Error(upError.message);
  }
  await saveReconciled(folderId);
}

function sameFlags(a: string[], b: string[]): boolean {
  return a.length === b.length && [...a].sort().join() === [...b].sort().join();
}

async function saveReconciled(id: string) {
  const { error } = await supabase
    .from('mail_folders')
    .update({ reconciled_at: new Date().toISOString() })
    .eq('id', id);
  if (error) throw new Error(error.message);
}

// Postvak IN is the only folder whose new mail can be important.
function isInbox(folder: Folder): boolean {
  return folder.special_use === '\\Inbox' || folder.path === 'INBOX';
}

/**
 * Suggests a todo (one per thread) and pushes for the unread VIP mail in a batch of new messages.
 * Returns that mail so it can be flagged on the server. A failed push is logged, never retried:
 * it must not hold up the mirror.
 */
async function triage(folder: Folder, stored: TriageMessage[]): Promise<TriageMessage[]> {
  if (!isInbox(folder) || stored.length === 0) return [];
  const { data: vipRows, error } = await supabase.from('mail_vips').select('address');
  if (error) throw new Error(error.message);
  const vips = new Set((vipRows ?? []).map((v) => normalizeAddress(v.address as string)));
  const important = pickImportant(stored, vips, Deno.env.get('EMAIL_USER'));
  if (important.length === 0) return [];

  // A reply in a thread that already has a suggestion adds no second one.
  const { error: suggestError } = await supabase.from('todo_suggestions').upsert(
    important.map((m) => ({
      thread_key: m.thread_key,
      message_id: m.id,
      title: suggestionTitle(m),
      sender: m.from_name?.trim() || m.from_address || '',
    })),
    { onConflict: 'thread_key', ignoreDuplicates: true },
  );
  if (suggestError) throw new Error(suggestError.message);

  try {
    await pushToDevices(supabase, [pushFor(important)]);
  } catch (e) {
    console.error('Mail push failed:', message(e));
  }
  return important;
}

/** Flags the important mail on the server and in the mirror. Needs the folder opened for writing. */
async function flagOnServer(client: ImapFlow, folder: Folder, important: TriageMessage[]) {
  if (important.length === 0) return;
  const { data: rows, error } = await supabase
    .from('mail_messages')
    .select('id, uid')
    .in(
      'id',
      important.map((m) => m.id),
    );
  if (error) throw new Error(error.message);
  if (rows.length === 0) return;

  const lock = await client.getMailboxLock(folder.path);
  try {
    await client.messageFlagsAdd(rows.map((r) => r.uid).join(','), [FLAGGED], { uid: true });
  } finally {
    lock.release();
  }
  for (const m of important) {
    const flags = [...m.flags.filter((f) => f !== FLAGGED), FLAGGED];
    const { error: updateError } = await supabase
      .from('mail_messages')
      .update({ flags })
      .eq('id', m.id);
    if (updateError) throw new Error(updateError.message);
  }
}

/** One push per outage when no folder has synced for a day; a later sync re-arms it. */
async function alertIfStale() {
  const { data: folders, error } = await supabase
    .from('mail_folders')
    .select('synced_at, created_at')
    .eq('sync_enabled', true);
  if (error) throw new Error(error.message);
  if (folders.length === 0) return;
  // A folder that never synced counts from when it appeared.
  const latest = Math.max(...folders.map((f) => Date.parse(f.synced_at ?? f.created_at)));

  const { data: state, error: stateError } = await supabase
    .from('mail_sync_state')
    .select('alerted_at')
    .eq('id', true)
    .single();
  if (stateError) throw new Error(stateError.message);
  const alertedAt = state.alerted_at ? Date.parse(state.alerted_at) : null;
  if (!syncIsStale(latest, alertedAt, Date.now(), STALE_AFTER_MS)) return;

  // Marked only after the push went out, so a failed push is tried again next minute.
  await pushToDevices(supabase, [{ ...STALE_SYNC_PUSH, data: {} }]);
  const { error: markError } = await supabase
    .from('mail_sync_state')
    .update({ alerted_at: new Date().toISOString() })
    .eq('id', true);
  if (markError) throw new Error(markError.message);
}
