import { addMonths, format } from 'date-fns';
import { nl } from 'date-fns/locale';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Dialog } from '@/components/Dialog';
import { Text } from '@/components/Text';
import { SmallHeader } from '@/components/Typography';
import { monthGrid } from '@/features/todos/monthGrid';
import { fromDayKey, toDayKey } from '@/lib/days';
import { palette } from '@/theme/palette';

const WEEKDAYS = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'];

interface DatePickerDialogProps {
  /** The selected `yyyy-MM-dd` day; the calendar opens on its month, or on today's. */
  value: string | null;
  today: string;
  onSelect: (day: string) => void;
  onClose: () => void;
}

interface MonthArrowProps {
  direction: 'back' | 'forward';
  onPress: () => void;
}

function MonthArrow({ direction, onPress }: MonthArrowProps) {
  const Icon = direction === 'back' ? ChevronLeft : ChevronRight;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={direction === 'back' ? 'Vorige maand' : 'Volgende maand'}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded border border-line bg-surface-raised active:bg-line"
    >
      <Icon size={22} color={palette.ink.DEFAULT} strokeWidth={2} />
    </Pressable>
  );
}

/** A month calendar in a dialog; tapping a day picks it. */
export function DatePickerDialog({ value, today, onSelect, onClose }: DatePickerDialogProps) {
  const [shown, setShown] = useState(value ?? today);
  const month = shown.slice(0, 7);
  const moveMonth = (months: number) =>
    setShown(toDayKey(addMonths(fromDayKey(`${month}-01`), months)));

  return (
    <Dialog onClose={onClose}>
      <View className="flex-row items-center justify-between">
        <MonthArrow direction="back" onPress={() => moveMonth(-1)} />
        <SmallHeader>{format(fromDayKey(shown), 'LLLL yyyy', { locale: nl })}</SmallHeader>
        <MonthArrow direction="forward" onPress={() => moveMonth(1)} />
      </View>
      <View className="flex-row">
        {WEEKDAYS.map((weekday) => (
          <Text key={weekday} className="flex-1 text-center text-xs text-ink-muted">
            {weekday}
          </Text>
        ))}
      </View>
      <View className="gap-1">
        {monthGrid(shown).map((week) => (
          <View key={week[0]} className="flex-row gap-1">
            {week.map((day) => {
              const selected = day === value;
              const inMonth = day.startsWith(month);
              return (
                <Pressable
                  key={day}
                  accessibilityRole="button"
                  accessibilityLabel={format(fromDayKey(day), 'EEEE d MMMM', { locale: nl })}
                  onPress={() => onSelect(day)}
                  className={`h-10 flex-1 items-center justify-center rounded border ${
                    selected
                      ? 'border-accent bg-accent'
                      : day === today
                        ? 'border-accent'
                        : 'border-transparent active:bg-line'
                  }`}
                >
                  <Text
                    className={
                      selected ? 'font-semibold text-accent-fg' : inMonth ? '' : 'text-ink-subtle'
                    }
                  >
                    {Number(day.slice(8))}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </Dialog>
  );
}
