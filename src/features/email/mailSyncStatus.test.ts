import { describe, expect, it } from 'vitest';

import { folderSyncState, syncSummary } from '@/features/email/mailSyncStatus';

const ok = { backfill_before_uid: 0, last_error: null };
const loading = { backfill_before_uid: 120, last_error: null };
const notStarted = { backfill_before_uid: null, last_error: null };
const failed = { backfill_before_uid: 0, last_error: 'timeout' };

describe('folderSyncState', () => {
  it('reads the backfill cursor and the last error', () => {
    expect(folderSyncState(ok)).toBe('ok');
    expect(folderSyncState(loading)).toBe('backfilling');
    expect(folderSyncState(notStarted)).toBe('backfilling');
    expect(folderSyncState({ ...loading, last_error: 'timeout' })).toBe('error');
  });
});

describe('syncSummary', () => {
  it('is empty when everything is in sync', () => {
    expect(syncSummary([ok, ok])).toBeNull();
    expect(syncSummary([])).toBeNull();
  });

  it('reports errors before a running backfill', () => {
    expect(syncSummary([ok, loading, failed])).toBe('Synchroniseren van 1 map mislukt.');
    expect(syncSummary([failed, failed])).toBe('Synchroniseren van 2 mappen mislukt.');
  });

  it('reports a running backfill', () => {
    expect(syncSummary([ok, loading])).toBe('Oude e-mail wordt nog geladen.');
  });
});
