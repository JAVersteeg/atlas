import { format } from 'date-fns';
import { nl } from 'date-fns/locale';

import { toDayKey } from '@/lib/days';
import type { Note } from '@/features/notes/noteForm';

/** Whether a note shows under Werk or Privé. One without a label is not work, so it is under Privé. */
export function isInContext(note: Pick<Note, 'context'>, context: 'private' | 'work'): boolean {
  return (note.context === 'work') === (context === 'work');
}

export type NoteListItem = Pick<Note, 'id' | 'title' | 'is_favorite' | 'context' | 'updated_at'>;

/** The favourites and the rest, each last edited first. */
export function splitNotes(notes: readonly NoteListItem[]): {
  favorites: NoteListItem[];
  others: NoteListItem[];
} {
  const sorted = [...notes].sort(
    (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
  );
  return {
    favorites: sorted.filter((note) => note.is_favorite),
    others: sorted.filter((note) => !note.is_favorite),
  };
}

/** When a note was edited: "09:41" today, "25 nov" this year, "25 nov 2025" before that. */
export function editedLabel(updatedAt: string, today: string): string {
  const date = new Date(updatedAt);
  const day = toDayKey(date);
  if (day === today) return format(date, 'HH:mm');
  const pattern = day.slice(0, 4) === today.slice(0, 4) ? 'd MMM' : 'd MMM yyyy';
  return format(date, pattern, { locale: nl }).replace(/\./g, '');
}
