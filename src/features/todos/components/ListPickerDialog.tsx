import { Check } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Dialog } from '@/components/Dialog';
import { Text } from '@/components/Text';
import type { TodoList } from '@/features/todos/hooks/useTodoLists';
import { palette } from '@/theme/palette';

interface ListPickerDialogProps {
  lists: TodoList[];
  value: string | null;
  onSelect: (listId: string) => void;
  /** When given, an "Alle lijsten" row comes first; it is picked when `value` is null. */
  onSelectAll?: () => void;
  onClose: () => void;
}

interface OptionRowProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

function OptionRow({ label, selected, onPress }: OptionRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      className="min-h-12 flex-row items-center gap-2.5 border-t border-line py-2.5 active:bg-line"
    >
      <Text
        className={`flex-1 font-geo text-base font-normal ${selected ? 'text-ink' : 'text-ink-muted'}`}
      >
        {label}
      </Text>
      {selected ? <Check size={16} color={palette.accent.DEFAULT} strokeWidth={2.5} /> : null}
    </Pressable>
  );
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
      <Text className="font-engraved text-lg font-normal">Lijst</Text>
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
