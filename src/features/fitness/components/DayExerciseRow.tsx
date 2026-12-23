import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import { Metric, SmallHeader } from '@/components/Typography';
import type { DayExercise } from '@/features/fitness/hooks/useDaySets';

interface DayExerciseRowProps {
  entry: DayExercise;
  onPress: (entry: DayExercise) => void;
}

/** One exercise of the day and how many sets it got; opens the exercise. */
export function DayExerciseRow({ entry, onPress }: DayExerciseRowProps) {
  const count = entry.sets.length;
  const unit = count === 1 ? 'set' : 'sets';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${entry.exercise.name}, ${count} ${unit}`}
      onPress={() => onPress(entry)}
      className="h-[50px] flex-row items-center gap-3 border-b border-line active:bg-surface-muted"
    >
      <SmallHeader numberOfLines={1} className="flex-1 text-lg">
        {entry.exercise.name}
      </SmallHeader>
      <View className="flex-row items-baseline gap-1">
        <Metric>{count}</Metric>
        <Text className="text-xs text-ink-subtle">{unit}</Text>
      </View>
    </Pressable>
  );
}
