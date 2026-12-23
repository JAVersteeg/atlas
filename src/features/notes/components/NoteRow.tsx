import { memo } from 'react';
import { Pressable } from 'react-native';

import { Text } from '@/components/Text';
import { editedLabel, type NoteListItem } from '@/features/notes/noteList';

interface NoteRowProps {
  note: NoteListItem;
  today: string;
  onOpen: (noteId: string) => void;
}

/** One note in the list: its title and when it was last edited. */
export const NoteRow = memo(function NoteRow({ note, today, onOpen }: NoteRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => onOpen(note.id)}
      className="h-[46px] flex-row items-center gap-3 border-b border-line active:bg-surface-muted"
    >
      <Text className="flex-1" numberOfLines={1}>
        {note.title}
      </Text>
      <Text className="font-display text-sm text-ink-subtle">
        {editedLabel(note.updated_at, today)}
      </Text>
    </Pressable>
  );
});
