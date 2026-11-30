import { CalendarDays, Cake, X } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import type { DayNote } from '@/features/dashboard/daySchedule';
import { palette } from '@/theme/palette';

interface DayNotesProps {
  notes: DayNote[];
  onDismiss: (id: string) => void;
}

/** Today's all-day events, birthdays first, each closable until tomorrow's. */
export function DayNotes({ notes, onDismiss }: DayNotesProps) {
  if (notes.length === 0) return null;
  const sorted = [...notes].sort((a, b) => Number(b.isBirthday) - Number(a.isBirthday));
  return (
    <View className="gap-2">
      {sorted.map((note) => {
        const Icon = note.isBirthday ? Cake : CalendarDays;
        return (
          <View
            key={note.id}
            className="flex-row items-center gap-2.5 border border-line-strong bg-surface-muted py-1 pl-3"
          >
            <Icon size={18} color={palette.ink.subtle} strokeWidth={1.5} />
            <Text className="flex-1 font-geo text-sm font-normal" numberOfLines={2}>
              {note.title}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${note.title} verbergen`}
              onPress={() => onDismiss(note.id)}
              className="h-11 w-11 items-center justify-center"
            >
              <X size={16} color={palette.ink.subtle} strokeWidth={2} />
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}
