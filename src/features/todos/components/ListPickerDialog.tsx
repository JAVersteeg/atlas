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
  onClose: () => void;
}

/** The todo lists as rows; tapping one picks it. */
export function ListPickerDialog({ lists, value, onSelect, onClose }: ListPickerDialogProps) {
  return (
    <Dialog onClose={onClose}>
      <Text className="font-engraved text-lg font-normal">Lijst</Text>
      <View>
        {lists.map((list) => {
          const selected = list.id === value;
          return (
            <Pressable
              key={list.id}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => onSelect(list.id)}
              className="min-h-12 flex-row items-center gap-2.5 border-t border-line py-2.5 active:bg-line"
            >
              <Text
                className={`flex-1 font-geo text-base font-normal ${selected ? 'text-ink' : 'text-ink-muted'}`}
              >
                {list.name}
              </Text>
              {selected ? (
                <Check size={16} color={palette.accent.DEFAULT} strokeWidth={2.5} />
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </Dialog>
  );
}
