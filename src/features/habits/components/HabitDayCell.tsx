import { Check, X } from 'lucide-react-native';
import { memo } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import { Metric } from '@/components/Typography';
import { formatValue, HABIT_CELL_WIDTH } from '@/features/habits/habitDays';
import { palette } from '@/theme/palette';

interface HabitDayCellProps {
  label: string;
  /** Whether the day has a check-in. */
  checked: boolean;
  /** A numeric habit shows `value` and opens the value field; otherwise the cell toggles. */
  numeric: boolean;
  value: number | null | undefined;
  /** Shown under a filled-in value. */
  unit: string | null;
  isToday: boolean;
  onPress: () => void;
}

/**
 * One habit on one day: a gold check when done, a faint cross when not. Numeric habits show their
 * value (a faint 0 when empty) instead and open the value field on tap; yes/no habits toggle.
 */
export const HabitDayCell = memo(function HabitDayCell({
  label,
  checked,
  numeric,
  value,
  unit,
  isToday,
  onPress,
}: HabitDayCellProps) {
  return (
    <Pressable
      accessibilityRole={numeric ? 'button' : 'checkbox'}
      accessibilityLabel={label}
      accessibilityState={numeric ? undefined : { checked }}
      onPress={onPress}
      className={`h-12 items-center justify-center ${isToday ? 'bg-surface-raised' : ''}`}
      style={{ width: HABIT_CELL_WIDTH }}
    >
      {numeric && typeof value === 'number' ? (
        // The unit hangs below the value so the value keeps its place in the row.
        <View className="w-full items-center">
          <Metric className="text-base font-bold text-accent">{formatValue(value)}</Metric>
          {unit ? (
            <Text
              className="absolute left-0 right-0 top-full -mt-1.5 text-center text-[9px] text-ink-subtle"
              numberOfLines={1}
            >
              {unit}
            </Text>
          ) : null}
        </View>
      ) : !numeric && checked ? (
        <Check size={16} color={palette.accent.DEFAULT} strokeWidth={3} />
      ) : numeric ? (
        <Metric className="text-base font-bold text-ink-faint">0</Metric>
      ) : (
        <X size={14} color={palette.ink.faint} strokeWidth={2} />
      )}
    </Pressable>
  );
});
