import { Trophy } from 'lucide-react-native';
import { Pressable } from 'react-native';

import { Text } from '@/components/Text';
import { Metric } from '@/components/Typography';
import { formatDuration, setWeight, type ExerciseSet } from '@/features/fitness/sets';
import { palette } from '@/theme/palette';

interface SetRowProps {
  /** The set number; left out, the column is hidden. */
  number?: number;
  set: ExerciseSet;
  bodyweight: boolean;
  isRecord: boolean;
  isSelected?: boolean;
  /** A line above the row (the log); history rows sit together without one. */
  divided?: boolean;
  /** Without it the row is read-only. */
  onPress?: (set: ExerciseSet) => void;
}

/** One logged set: its number, "82,5 × 8" (or a time), and a trophy when it is a record. */
export function SetRow({
  number,
  set,
  bodyweight,
  isRecord,
  isSelected,
  divided = true,
  onPress,
}: SetRowProps) {
  const weight = setWeight(set.weight_kg, bodyweight);
  const amount = set.seconds === null ? String(set.reps) : formatDuration(set.seconds);
  const unit = set.seconds === null ? 'reps' : '';
  return (
    <Pressable
      disabled={!onPress}
      onPress={() => onPress?.(set)}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${number === undefined ? '' : `Set ${number}: `}${weight === null ? '' : `${weight} kilo, `}${amount} ${unit}`}
      accessibilityState={onPress ? { selected: Boolean(isSelected) } : undefined}
      className={`-mx-2 flex-row items-center px-2 ${divided ? 'h-[46px] border-t border-line' : 'h-8'} ${isSelected ? 'bg-accent-soft' : ''}`}
    >
      {number !== undefined ? (
        <Metric className="w-8 text-sm text-ink-subtle">{number}</Metric>
      ) : null}
      <Metric className="flex-1 text-[17px] leading-[22px]">
        {weight === null ? null : (
          <>
            {weight}
            <Text className="font-display text-[17px] text-ink-subtle"> × </Text>
          </>
        )}
        {amount}
        {weight === null && unit ? (
          <Text className="text-xs text-ink-subtle">{` ${unit}`}</Text>
        ) : null}
      </Metric>
      {isRecord ? (
        <Trophy
          size={15}
          color={palette.accent.DEFAULT}
          strokeWidth={1.5}
          accessibilityLabel="Record"
        />
      ) : null}
    </Pressable>
  );
}
