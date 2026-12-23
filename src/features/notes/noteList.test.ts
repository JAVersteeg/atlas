import { describe, expect, it } from 'vitest';

import { editedLabel, isInContext, splitNotes, type NoteListItem } from '@/features/notes/noteList';

const note = (id: string, updated_at: string, is_favorite = false): NoteListItem => ({
  id,
  title: id,
  is_favorite,
  context: null,
  updated_at,
});

describe('splitNotes', () => {
  it('puts favourites apart, both last edited first', () => {
    const { favorites, others } = splitNotes([
      note('old', '2026-01-01T10:00:00+00:00'),
      note('fav-old', '2025-01-01T10:00:00+00:00', true),
      // The same instant format is not guaranteed, so times are compared, not strings.
      note('new', '2026-12-01T10:00:00.5+00:00'),
      note('fav-new', '2026-02-01T10:00:00+00:00', true),
    ]);
    expect(favorites.map((item) => item.id)).toEqual(['fav-new', 'fav-old']);
    expect(others.map((item) => item.id)).toEqual(['new', 'old']);
  });
});

describe('isInContext', () => {
  it.each([
    ['work', 'work', true],
    ['work', 'private', false],
    ['private', 'private', true],
    ['private', 'work', false],
    [null, 'private', true],
    [null, 'work', false],
  ] as const)('a note labelled %s, looking at %s: %s', (label, context, expected) => {
    expect(isInContext({ context: label }, context)).toBe(expected);
  });
});

describe('editedLabel', () => {
  it.each([
    [new Date(2026, 11, 23, 9, 5), '09:05'],
    [new Date(2026, 10, 3, 9, 5), '3 nov'],
    [new Date(2025, 2, 14, 9, 5), '14 mrt 2025'],
  ])('%s is %s', (date, expected) => {
    expect(editedLabel(date.toISOString(), '2026-12-23')).toBe(expected);
  });
});
