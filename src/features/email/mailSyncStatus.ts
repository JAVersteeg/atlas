/** The sync fields of a folder that decide what the app says about it. */
export interface FolderSync {
  /** `null`: not started, a UID above 0: the backfill is under way, 0: done. */
  backfill_before_uid: number | null;
  last_error: string | null;
}

export type FolderSyncState = 'error' | 'backfilling' | 'ok';

/** An error wins over a running backfill: it is the one thing that needs your attention. */
export function folderSyncState(folder: FolderSync): FolderSyncState {
  if (folder.last_error) return 'error';
  return folder.backfill_before_uid === 0 ? 'ok' : 'backfilling';
}

/** One line for the mail screen, or null when every folder is in sync. */
export function syncSummary(folders: FolderSync[]): string | null {
  const failed = folders.filter((f) => folderSyncState(f) === 'error').length;
  if (failed > 0) {
    return failed === 1
      ? 'Synchroniseren van 1 map mislukt.'
      : `Synchroniseren van ${failed} mappen mislukt.`;
  }
  const loading = folders.filter((f) => folderSyncState(f) === 'backfilling').length;
  if (loading > 0) return 'Oude e-mail wordt nog geladen.';
  return null;
}
