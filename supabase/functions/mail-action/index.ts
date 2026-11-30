// Changes mail on the IMAP server (read state, flag, archive, move, delete) and mirrors the result
// into mail_messages, so other mail clients and the app agree. Called by the app with the anon key.
import { createClient } from 'npm:@supabase/supabase-js@2';

import { createImapClient } from '../_shared/imap.ts';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
);

const MAX_MESSAGES = 100;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FLAG_ACTIONS: Record<string, { add: boolean; flag: string }> = {
  mark_read: { add: true, flag: '\\Seen' },
  mark_unread: { add: false, flag: '\\Seen' },
  flag: { add: true, flag: '\\Flagged' },
  unflag: { add: false, flag: '\\Flagged' },
};

interface Row {
  id: string;
  uid: number;
  folder_id: string;
  flags: string[];
}

interface Folder {
  id: string;
  path: string;
  special_use: string | null;
}

class BadRequest extends Error {}

Deno.serve(async (request) => {
  const client = createImapClient();
  try {
    const { messageIds, action, folderId } = await parseBody(request);
    const { data: rows, error } = await supabase
      .from('mail_messages')
      .select('id, uid, folder_id, flags')
      .in('id', messageIds);
    if (error) throw new Error(error.message);
    if (rows.length === 0) return Response.json({ ok: true });

    const { data: folders, error: folderError } = await supabase
      .from('mail_folders')
      .select('id, path, special_use');
    if (folderError) throw new Error(folderError.message);
    const byId = new Map(folders.map((f) => [f.id, f]));
    const target = destination(action, folderId, folders, byId);

    await client.connect();
    for (const [sourceId, group] of groupBy(rows, (r) => r.folder_id)) {
      const source = byId.get(sourceId);
      if (!source) continue;
      const lock = await client.getMailboxLock(source.path);
      try {
        const uids = group.map((r) => r.uid).join(',');
        if (action in FLAG_ACTIONS) {
          const { add, flag } = FLAG_ACTIONS[action];
          if (add) await client.messageFlagsAdd(uids, [flag], { uid: true });
          else await client.messageFlagsRemove(uids, [flag], { uid: true });
          await saveFlags(group, flag, add);
        } else if (action === 'delete' && source.special_use === '\\Trash') {
          // Already in the trash: this one is permanent.
          await client.messageDelete(uids, { uid: true });
          await removeRows(group);
        } else if (target && target.id !== source.id) {
          const moved = await client.messageMove(uids, target.path, { uid: true });
          await saveMoved(group, target.id, moved ? moved.uidMap : undefined);
        }
      } finally {
        lock.release();
      }
    }
    return Response.json({ ok: true });
  } catch (e) {
    const status = e instanceof BadRequest ? 400 : 500;
    return Response.json({ error: e instanceof Error ? e.message : String(e) }, { status });
  } finally {
    await client.logout().catch(() => {});
  }
});

async function parseBody(request: Request) {
  const body = await request.json().catch(() => null);
  const ids: unknown = body?.messageIds;
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > MAX_MESSAGES) {
    throw new BadRequest('messageIds must hold 1 to 100 ids');
  }
  if (!ids.every((id) => typeof id === 'string' && UUID.test(id))) {
    throw new BadRequest('messageIds must be uuids');
  }
  const action: unknown = body.action;
  const known = [...Object.keys(FLAG_ACTIONS), 'archive', 'delete', 'move'];
  if (typeof action !== 'string' || !known.includes(action)) {
    throw new BadRequest('unknown action');
  }
  const folderId: unknown = body.folderId;
  if (action === 'move' && (typeof folderId !== 'string' || !UUID.test(folderId))) {
    throw new BadRequest('move needs a folderId');
  }
  return { messageIds: ids as string[], action, folderId: folderId as string | undefined };
}

// The folder a message ends up in, for the actions that move it.
function destination(
  action: string,
  folderId: string | undefined,
  folders: Folder[],
  byId: Map<string, Folder>,
): Folder | undefined {
  if (action === 'move') {
    const folder = byId.get(folderId!);
    if (!folder) throw new BadRequest('unknown folder');
    return folder;
  }
  const special = action === 'archive' ? '\\Archive' : action === 'delete' ? '\\Trash' : null;
  if (special === null) return undefined;
  const folder = folders.find((f) => f.special_use === special);
  if (!folder) throw new BadRequest(`no ${special} folder`);
  return folder;
}

function groupBy<T>(items: T[], key: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(key(item), [...(groups.get(key(item)) ?? []), item]);
  return groups;
}

async function saveFlags(rows: Row[], flag: string, add: boolean) {
  for (const row of rows) {
    const rest = row.flags.filter((f) => f !== flag);
    const { error } = await supabase
      .from('mail_messages')
      .update({ flags: add ? [...rest, flag] : rest })
      .eq('id', row.id);
    if (error) throw new Error(error.message);
  }
}

async function removeRows(rows: Row[]) {
  const { error } = await supabase
    .from('mail_messages')
    .delete()
    .in(
      'id',
      rows.map((r) => r.id),
    );
  if (error) throw new Error(error.message);
}

// A moved message has a new UID in the new folder. Without the mapping, drop the row and let the
// sync fetch the message again from its new place.
async function saveMoved(rows: Row[], folderId: string, uidMap: Map<number, number> | undefined) {
  for (const row of rows) {
    const newUid = uidMap?.get(row.uid);
    const moved = newUid
      ? await supabase
          .from('mail_messages')
          .update({ folder_id: folderId, uid: newUid })
          .eq('id', row.id)
      : null;
    // No mapping, or the sync already stored the message under its new UID: drop the old row.
    if (!moved || moved.error?.code === '23505') {
      const { error } = await supabase.from('mail_messages').delete().eq('id', row.id);
      if (error) throw new Error(error.message);
    } else if (moved.error) {
      throw new Error(moved.error.message);
    }
  }
}
