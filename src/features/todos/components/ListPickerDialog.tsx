import { View } from 'react-native';

import { Dialog } from '@/components/Dialog';
import { OptionRow } from '@/components/OptionRow';
import { SectionTitle } from '@/components/Typography';
import type { TodoList } from '@/features/todos/hooks/useTodoLists';

interface ListPickerDialogProps {
  lists: TodoList[];
  value: string | null;
  onSelect: (listId: string) => void;
  /** When given, an "Alle lijsten" row comes first; it is picked when `value` is null. */
  onSelectAll?: () => void;
  onClose: () => void;
}

/** The todo lists as rows; tapping one picks it. */
export function ListPickerDialog({
  lists,
  value,
  onSelect,
  onSelectAll,
  onClose,
}: ListPickerDialogProps) {
  return (
    <Dialog onClose={onClose}>
      <SectionTitle>Lijst</SectionTitle>
      <View>
        {onSelectAll ? (
          <OptionRow label="Alle lijsten" selected={value === null} onPress={onSelectAll} />
        ) : null}
        {lists.map((list) => (
          <OptionRow
            key={list.id}
            label={list.name}
            selected={list.id === value}
            onPress={() => onSelect(list.id)}
          />
        ))}
      </View>
    </Dialog>
  );
}
