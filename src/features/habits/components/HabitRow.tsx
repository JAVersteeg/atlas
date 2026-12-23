import { memo } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import { HabitDayCell } from '@/features/habits/components/HabitDayCell';
import type { HabitCheckins, HabitDay } from '@/features/habits/habitDays';
import type { Habit } from '@/features/habits/hooks/useHabits';

interface HabitRowProps {
  habit: Habit;
  days: HabitDay[];
  /** This habit's check-ins only, so a tap re-renders one row, not all of them. */
  checkins: HabitCheckins | undefined;
  onToggle: (habitId: string, day: string) => void;
  onEditValue: (habit: Habit, day: HabitDay) => void;
  onOpen: (habit: Habit) => void;
  onEdit: (habit: Habit) => void;
  /** The last row has no divider; the table has no frame to close it. */
  isLast: boolean;
}

/** A habit's name and its recent days. Tap the name for its history, long-press to edit. */
export const HabitRow = memo(function HabitRow({
  habit,
  days,
  checkins,
  onToggle,
  onEditValue,
  onOpen,
  onEdit,
  isLast,
}: HabitRowProps) {
  const numeric = habit.kind === 'numeric';

  return (
    <View // -mx/px 14px: the divider runs to 2px from the screen edge while the content stays on the 16px margin.
      className={`-mx-[14px] flex-row items-center px-[14px] ${isLast ? '' : 'border-b border-line/60'}`}
    >
      <Pressable
        className="flex-1 py-2.5 pr-2 active:opacity-60"
        onPress={() => onOpen(habit)}
        onLongPress={() => onEdit(habit)}
      >
        <Text className="text-sm leading-tight" numberOfLines={1}>
          {habit.name}
        </Text>
      </Pressable>
      {days.map((day) => (
        <HabitDayCell
          key={day.key}
          label={`${habit.name}, ${day.weekday} ${day.dayOfMonth}`}
          checked={checkins?.has(day.key) ?? false}
          numeric={numeric}
          value={checkins?.get(day.key)}
          unit={habit.unit}
          isToday={day.isToday}
          onPress={() => (numeric ? onEditValue(habit, day) : onToggle(habit.id, day.key))}
        />
      ))}
    </View>
  );
});
