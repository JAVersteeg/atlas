import { Trophy } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import { Caption, Metric } from '@/components/Typography';
import { formatDuration, weightLabel, type ExerciseSet } from '@/features/fitness/sets';
import { palette } from '@/theme/palette';

interface SetRowProps {
  /** The set number; left out, the column is hidden. */
  number?: number;
  set: ExerciseSet;
  bodyweight: boolean;
  isRecord: boolean;
  isSelected?: boolean;
  /** A line under the row (the log); history rows sit together without one. */
  divided?: boolean;
  /** Without it the row is read-only. */
  onPress?: (set: ExerciseSet) => void;
}

/** One logged set: record trophy, set number (optional), weight, and reps or time. */
export function SetRow({
  number,
  set,
  bodyweight,
  isRecord,
  isSelected,
  divided = true,
  onPress,
}: SetRowProps) {
  const weight = weightLabel(set.weight_kg, bodyweight);
  return (
    <Pressable
      disabled={!onPress}
      onPress={() => onPress?.(set)}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityState={onPress ? { selected: Boolean(isSelected) } : undefined}
      className={`flex-row items-center px-2 ${divided ? 'border-b py-3' : 'py-1.5'} ${isSelected ? 'border-accent-softLine bg-accent-soft' : 'border-line'}`}
    >
      <View className="w-7">
        {isRecord ? (
          <Trophy
            size={18}
            color={palette.accent.DEFAULT}
            strokeWidth={2}
            accessibilityLabel="Record"
          />
        ) : null}
      </View>
      {number !== undefined ? (
        <Metric className="w-8 text-lg text-ink-muted">{number}</Metric>
      ) : null}
      <View className="flex-1 flex-row items-baseline gap-1">
        <Metric className="text-xl text-ink">{weight.value}</Metric>
        {weight.unit ? <Caption>{weight.unit}</Caption> : null}
      </View>
      <View className="flex-row items-baseline gap-1">
        {set.seconds !== null ? (
          <Metric className="text-xl text-ink">{formatDuration(set.seconds)}</Metric>
        ) : (
          <>
            <Metric className="text-xl text-ink">{set.reps}</Metric>
            <Text className="text-sm text-ink-subtle">reps</Text>
          </>
        )}
      </View>
    </Pressable>
  );
}
