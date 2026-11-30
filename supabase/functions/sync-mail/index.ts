// Mirrors the IMAP mailbox into mail_messages. pg_cron calls this every minute over the internal
// network. Per folder: new mail first, then a resumable newest-first backfill, within a time budget.
import type { ImapFlow } from 'npm:imapflow@1';
import { simpleParser } from 'npm:mailparser@3';
import { createClient } from 'npm:@supabase/supabase-js@2';

import { createImapClient } from '../_shared/imap.ts';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

const BUDGET_MS = 45_000;
const BATCH = 25;
const MAX_SOURCE_BYTES = 8_000_000;
const MAX_BODY_CHARS = 500_000;
const RECONCILE_EVERY_MS = 10 * 60_000;
const SKIPPED_FOLDERS = new Set(['\\Junk', '\\Trash']);

interface Folder {
  id: string;
  path: string;
  uidvalidity: number | null;
  last_uid: number;
  backfill_before_uid: number | null;
  reconciled_at: string | null;
}

interface Address {
  name: string;
  address: string;
}

Deno.serve(async () => {
  const deadline = Date.now() + BUDGET_MS;
  const client = createImapClient();

  try {
    await client.connect();
    await refreshFolders(client);
    const { data: folders, error } = await supabase
      .from('mail_folders')
      .select('id, path, uidvalidity, last_uid, backfill_before_uid, reconciled_at')
      .eq('sync_enabled', true)
      .order('synced_at', { ascending: true, nullsFirst: true });
    if (error) throw new Error(error.message);

    for (const folder of folders) {
      if (Date.now() >= deadline) break;
      try {
        await syncFolder(client, folder, deadline);
        await supabase
          .from('mail_folders')
          .update({ synced_at: new Date().toISOString(), last_error: null })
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
  }
});

function message(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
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

async function syncFolder(client: ImapFlow, folder: Folder, deadline: number) {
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
        await storeBatch(client, folder.id, batch);
        lastUid = batch[batch.length - 1];
        await saveCursor(folder.id, { last_uid: lastUid });
      }
    }

    // Backfill, newest first.
    while (backfillBefore > 1 && Date.now() < deadline) {
      const older = (await client.search({ uid: `1:${backfillBefore - 1}` }, { uid: true })) || [];
      if (older.length === 0) {
        backfillBefore = 0;
        await saveCursor(folder.id, { backfill_before_uid: 0 });
        break;
      }
      const batch = older.slice(-BATCH);
      await storeBatch(client, folder.id, batch);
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

async function storeBatch(client: ImapFlow, folderId: string, uids: number[]) {
  // imapflow cannot run a command while a fetch is still streaming, so collect the metadata first.
  const metas = [];
  for await (const meta of client.fetch(
    uids.join(','),
    { uid: true, flags: true, size: true, internalDate: true, envelope: true },
    { uid: true },
  )) {
    metas.push(meta);
  }
  if (metas.length === 0) return;
  const rows = [];
  for (const meta of metas) rows.push(await buildRow(client, folderId, meta));
  const { error } = await supabase
    .from('mail_messages')
    .upsert(rows, { onConflict: 'folder_id,uid', ignoreDuplicates: true });
  if (error) throw new Error(error.message);
}

// deno-lint-ignore no-explicit-any
async function buildRow(client: ImapFlow, folderId: string, meta: any) {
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
  };
  // Oversized messages keep their envelope only.
  if (meta.size > MAX_SOURCE_BYTES) return row;

  const full = await client.fetchOne(String(meta.uid), { source: true }, { uid: true });
  if (!full || !full.source) return row;
  const parsed = await simpleParser(full.source);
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
