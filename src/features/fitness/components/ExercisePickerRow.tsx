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
      className="min-h-14 flex-row items-center gap-3 border-b border-line px-4 py-3 active:bg-surface-muted"
    >
      <Text numberOfLines={1} className="flex-1 text-base text-ink">
        {before}
        {match ? <Text className="font-semibold text-accent">{match}</Text> : null}
        {after}
      </Text>
      {isDone ? (
        <View className="flex-row items-center gap-1">
          <Check size={16} color={palette.success.DEFAULT} strokeWidth={2.5} />
          <Text className="text-sm text-success">Gedaan</Text>
        </View>
      ) : null}
    </Pressable>
  );
});
