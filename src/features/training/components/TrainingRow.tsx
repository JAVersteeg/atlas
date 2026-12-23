import { Trash2 } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import { SportIcon } from '@/features/training/components/SportIcon';
import type { PlannedTraining } from '@/features/training/nextTrainings';
import { shortDay } from '@/lib/days';
import { palette } from '@/theme/palette';

interface TrainingRowProps {
  training: PlannedTraining;
  /** It is loaded in the form above. */
  isEditing: boolean;
  onEdit: () => void;
  onRemove: () => void;
}

/** One planned training: its day, sport and name, with the description under it. */
export function TrainingRow({ training, isEditing, onEdit, onRemove }: TrainingRowProps) {
  const details = training.description ?? (training.calendar_event_id ? 'in je agenda' : null);
  return (
    <View className="flex-row items-center border-b border-line">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${training.name} bewerken`}
        accessibilityState={{ selected: isEditing }}
        onPress={onEdit}
        className={`min-h-[46px] flex-1 flex-row items-center gap-3 py-2 active:bg-surface-muted ${isEditing ? 'bg-accent-soft' : ''}`}
      >
        <Text className="w-12 font-display text-sm text-ink-muted">{shortDay(training.day)}</Text>
        <SportIcon sport={training.sport} size={17} color={palette.calendar.sport} />
        <View className="flex-1">
          <Text numberOfLines={1}>{training.name}</Text>
          {details ? (
            <Text className="text-xs text-ink-subtle" numberOfLines={2}>
              {details}
            </Text>
          ) : null}
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${training.name} verwijderen`}
        onPress={onRemove}
        className="-mr-3 h-11 w-11 items-center justify-center active:opacity-60"
      >
        <Trash2 size={16} color={palette.ink.faint} strokeWidth={1.5} />
      </Pressable>
    </View>
  );
}
