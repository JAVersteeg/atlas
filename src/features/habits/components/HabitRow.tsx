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
}: HabitRowProps) {
  const numeric = habit.kind === 'numeric';

  return (
    <View className="flex-row items-center">
      <Pressable
        className="h-[46px] flex-1 flex-row items-center gap-1.5 pr-2 active:opacity-60"
        onPress={() => onOpen(habit)}
        onLongPress={() => onEdit(habit)}
      >
        <Text className="shrink" numberOfLines={1}>
          {habit.name}
        </Text>
        {habit.unit ? <Text className="text-xs text-ink-subtle">{habit.unit}</Text> : null}
      </Pressable>
      {days.map((day, index) => (
        <HabitDayCell
          key={day.key}
          label={`${habit.name}, ${day.weekday} ${day.dayOfMonth}`}
          checked={checkins?.has(day.key) ?? false}
          numeric={numeric}
          value={checkins?.get(day.key)}
          joinsLeft={checkins?.has(days[index - 1]?.key ?? '') ?? false}
          joinsRight={checkins?.has(days[index + 1]?.key ?? '') ?? false}
          isToday={day.isToday}
          onPress={() => (numeric ? onEditValue(habit, day) : onToggle(habit.id, day.key))}
        />
      ))}
    </View>
  );
});
