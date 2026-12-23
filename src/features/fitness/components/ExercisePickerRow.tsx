import { Check } from 'lucide-react-native';
import { memo } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import { splitMatch } from '@/features/fitness/picker';
import type { Exercise } from '@/features/fitness/sets';
import { palette } from '@/theme/palette';

interface ExercisePickerRowProps {
  exercise: Exercise;
  /** Already logged on the day being filled. */
  isDone: boolean;
  query: string;
  onPress: (exercise: Exercise) => void;
}

/** One exercise by name, the search match in gold. */
export const ExercisePickerRow = memo(function ExercisePickerRow({
  exercise,
  isDone,
  query,
  onPress,
}: ExercisePickerRowProps) {
  const { before, match, after } = splitMatch(exercise.name, query);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${exercise.name}${isDone ? ', al gedaan' : ''}`}
      onPress={() => onPress(exercise)}
      className="active:bg-surface-muted"
    >
      <View className="mx-5 h-[46px] flex-row items-center gap-3 border-b border-line">
        <Text numberOfLines={1} className="flex-1">
          {before}
          {match ? <Text className="font-medium text-accent">{match}</Text> : null}
          {after}
        </Text>
        {isDone ? (
          <View className="flex-row items-center gap-1">
            <Check size={14} color={palette.success.DEFAULT} strokeWidth={2} />
            <Text className="text-xs text-success-softFg">Gedaan</Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
});
