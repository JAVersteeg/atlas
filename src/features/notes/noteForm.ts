import type { Database } from '@/types/database';

export type Note = Database['public']['Tables']['notes']['Row'];
export type NotePayload = Pick<Note, 'title' | 'body' | 'is_favorite' | 'context'>;

export interface NoteFormValues {
  title: string;
  body: string;
  isFavorite: boolean;
  context: 'private' | 'work' | null;
}

export const EMPTY_NOTE: NoteFormValues = {
  title: '',
  body: '',
  isFavorite: false,
  context: null,
};

export function formFromNote(note: Note): NoteFormValues {
  return {
    title: note.title,
    body: note.body,
    isFavorite: note.is_favorite,
    // The database stores free text, so anything else counts as none.
    context: note.context === 'work' || note.context === 'private' ? note.context : null,
  };
}

/** Whether Back has something to do: a new note without title and body is simply dropped. */
export function isNoteChanged(
  values: NoteFormValues,
  stored: NoteFormValues,
  isNew: boolean,
): boolean {
  if (isNew && !values.title.trim() && !values.body.trim()) return false;
  return JSON.stringify(values) !== JSON.stringify(stored);
}

export type NoteFormResult = { ok: true; payload: NotePayload } | { ok: false; error: string };

/** Validates the form and turns it into what the database stores. */
export function buildNotePayload(values: NoteFormValues): NoteFormResult {
  const title = values.title.trim();
  if (!title) return { ok: false, error: 'Geef de notitie een titel.' };
  return {
    ok: true,
    payload: {
      title,
      body: values.body.trim() ? values.body : '',
      is_favorite: values.isFavorite,
      context: values.context,
    },
  };
}
