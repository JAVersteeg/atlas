import { memo } from 'react';
import { Pressable, View } from 'react-native';

import { Metric } from '@/components/Typography';
import { formatValue, HABIT_CELL_WIDTH } from '@/features/habits/habitDays';

interface HabitDayCellProps {
  label: string;
  /** Whether the day has a check-in. */
  checked: boolean;
  /** A numeric habit shows `value` and opens the value field; otherwise the cell toggles. */
  numeric: boolean;
  value: number | null | undefined;
  isToday: boolean;
  /** Done on the day in the next column too: a line joins the two. */
  joinsLeft: boolean;
  joinsRight: boolean;
  onPress: () => void;
}

/**
 * One habit on one day: a gold diamond when done, joined to its neighbours, a dot when not. Numeric
 * habits show their value (a faint 0 when empty) and open the value field on tap; others toggle.
 */
export const HabitDayCell = memo(function HabitDayCell({
  label,
  checked,
  numeric,
  value,
  isToday,
  joinsLeft,
  joinsRight,
  onPress,
}: HabitDayCellProps) {
  const filled = typeof value === 'number';
  return (
    <Pressable
      accessibilityRole={numeric ? 'button' : 'checkbox'}
      accessibilityLabel={label}
      accessibilityState={numeric ? undefined : { checked }}
      onPress={onPress}
      className={`h-[46px] items-center justify-center ${isToday ? 'bg-surface-raised' : ''}`}
      style={{ width: HABIT_CELL_WIDTH }}
    >
      {numeric ? (
        <Metric className={filled ? 'text-accent' : 'text-ink-faint'}>
          {filled ? formatValue(value) : '0'}
        </Metric>
      ) : checked ? (
        <>
          {joinsLeft ? (
            <View className="absolute left-0 right-1/2 top-1/2 h-px bg-accent-strong" />
          ) : null}
          {joinsRight ? (
            <View className="absolute left-1/2 right-0 top-1/2 h-px bg-accent-strong" />
          ) : null}
          <View className="h-[7px] w-[7px] rotate-45 bg-accent" />
        </>
      ) : (
        <View className="h-[3px] w-[3px] rounded-full bg-ink-faint" />
      )}
    </Pressable>
  );
});
