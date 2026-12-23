import { describe, expect, it } from 'vitest';

import {
  buildNotePayload,
  EMPTY_NOTE,
  formFromNote,
  isNoteChanged,
  type Note,
} from '@/features/notes/noteForm';

const NOTE: Note = {
  id: 'n',
  title: 'Paklijst',
  body: '- [ ] tent',
  is_favorite: true,
  context: 'private',
  created_at: '',
  updated_at: '',
};

describe('isNoteChanged', () => {
  it('drops a new note without title and body, whatever else was set', () => {
    expect(isNoteChanged(EMPTY_NOTE, EMPTY_NOTE, true)).toBe(false);
    expect(isNoteChanged({ ...EMPTY_NOTE, isFavorite: true, body: ' \n' }, EMPTY_NOTE, true)).toBe(
      false,
    );
    expect(isNoteChanged({ ...EMPTY_NOTE, body: 'tekst' }, EMPTY_NOTE, true)).toBe(true);
  });

  it('sees any change to an existing note, also emptying it', () => {
    const stored = formFromNote(NOTE);
    expect(isNoteChanged(stored, stored, false)).toBe(false);
    expect(isNoteChanged({ ...stored, isFavorite: false }, stored, false)).toBe(true);
    expect(isNoteChanged({ ...stored, title: '', body: '' }, stored, false)).toBe(true);
  });
});

describe('buildNotePayload', () => {
  it('needs a title', () => {
    expect(buildNotePayload({ ...EMPTY_NOTE, title: ' ', body: 'tekst' })).toEqual({
      ok: false,
      error: 'Geef de notitie een titel.',
    });
  });

  it('round-trips a stored note', () => {
    expect(buildNotePayload(formFromNote(NOTE))).toEqual({
      ok: true,
      payload: { title: 'Paklijst', body: '- [ ] tent', is_favorite: true, context: 'private' },
    });
  });
});
