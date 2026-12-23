import { View } from 'react-native';

import { Text } from '@/components/Text';
import { Metric } from '@/components/Typography';
import { HABIT_CELL_WIDTH, type HabitDay } from '@/features/habits/habitDays';

interface HabitDaysHeaderProps {
  days: HabitDay[];
  /** Habits done today, out of `total`. */
  done: number;
  total: number;
}

/** Today's score, and the weekday and date above each column; today's column has a band. */
export function HabitDaysHeader({ days, done, total }: HabitDaysHeaderProps) {
  return (
    <View className="flex-row items-center">
      <View className="flex-1 flex-row items-baseline gap-1.5">
        <Metric className="text-2xl">{done}</Metric>
        <Text className="text-xs text-ink-subtle">van {total} vandaag</Text>
      </View>
      {days.map((day) => (
        <View
          key={day.key}
          className={`h-[46px] items-center justify-center ${day.isToday ? 'bg-surface-raised' : ''}`}
          style={{ width: HABIT_CELL_WIDTH }}
        >
          <Text className={`text-2xs ${day.isToday ? '' : 'text-ink-subtle'}`}>{day.weekday}</Text>
          <Metric className={day.isToday ? '' : 'text-ink-muted'}>{day.dayOfMonth}</Metric>
        </View>
      ))}
    </View>
  );
}
