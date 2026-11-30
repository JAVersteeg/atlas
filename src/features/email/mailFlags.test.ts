import { describe, expect, it } from 'vitest';

import { flagsAfter, withFlag } from '@/features/email/mailFlags';

describe('withFlag', () => {
  it('adds a flag once and removes it', () => {
    expect(withFlag(['\\Seen'], '\\Flagged', true)).toEqual(['\\Seen', '\\Flagged']);
    expect(withFlag(['\\Flagged'], '\\Flagged', true)).toEqual(['\\Flagged']);
    expect(withFlag(['\\Seen', '\\Flagged'], '\\Flagged', false)).toEqual(['\\Seen']);
  });
});

describe('flagsAfter', () => {
  it('changes the flags for read and flag actions', () => {
    expect(flagsAfter({ action: 'mark_read' }, [])).toEqual(['\\Seen']);
    expect(flagsAfter({ action: 'mark_unread' }, ['\\Seen'])).toEqual([]);
    expect(flagsAfter({ action: 'flag' }, [])).toEqual(['\\Flagged']);
    expect(flagsAfter({ action: 'unflag' }, ['\\Flagged'])).toEqual([]);
  });

  it('is null for actions that take the message out of its folder', () => {
    expect(flagsAfter({ action: 'archive' }, [])).toBeNull();
    expect(flagsAfter({ action: 'delete' }, [])).toBeNull();
    expect(flagsAfter({ action: 'move', folderId: 'x' }, [])).toBeNull();
  });
});
