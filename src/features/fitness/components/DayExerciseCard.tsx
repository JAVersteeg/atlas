import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import { Metric, SmallHeader } from '@/components/Typography';
import type { DayExercise } from '@/features/fitness/hooks/useDaySets';

interface DayExerciseCardProps {
  entry: DayExercise;
  onPress: (entry: DayExercise) => void;
}

/** One exercise of the day and how many sets it got; opens the exercise. */
export function DayExerciseCard({ entry, onPress }: DayExerciseCardProps) {
  const count = entry.sets.length;
  const unit = count === 1 ? 'set' : 'sets';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${entry.exercise.name}, ${count} ${unit}`}
      onPress={() => onPress(entry)}
      className="min-h-14 flex-row items-center gap-3 rounded-lg border border-line bg-surface-muted px-4 py-3 active:bg-surface-raised"
    >
      <SmallHeader numberOfLines={1} className="flex-1 text-base">
        {entry.exercise.name}
      </SmallHeader>
      <View className="flex-row items-baseline gap-1">
        <Metric className="text-lg text-ink">{count}</Metric>
        <Text className="text-sm text-ink-subtle">{unit}</Text>
      </View>
    </Pressable>
  );
}
