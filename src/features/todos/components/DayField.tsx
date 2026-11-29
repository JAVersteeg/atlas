import { addDays } from 'date-fns';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Chip } from '@/components/Chip';
import { Text } from '@/components/Text';
import { SmallHeader } from '@/components/Typography';
import { DatePickerDialog } from '@/features/todos/components/DatePickerDialog';
import { dueLabel } from '@/features/todos/dueLabel';
import { fromDayKey, toDayKey } from '@/lib/days';
import { palette } from '@/theme/palette';

interface DayFieldProps {
  label: string;
  /** `yyyy-MM-dd`, or null for no day. */
  value: string | null;
  today: string;
  /** Adds a "Geen" choice that clears the day. */
  allowClear?: boolean;
  onChange: (day: string | null) => void;
}

interface ArrowProps {
  direction: 'back' | 'forward';
  onPress: () => void;
}

function Arrow({ direction, onPress }: ArrowProps) {
  const Icon = direction === 'back' ? ChevronLeft : ChevronRight;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={direction === 'back' ? 'Een dag eerder' : 'Een dag later'}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded border border-line bg-surface-raised active:bg-line"
    >
      <Icon size={22} color={palette.ink.DEFAULT} strokeWidth={2} />
    </Pressable>
  );
}

/** Picks a day: quick choices, plus − and + to move a day at a time. */
export function DayField({ label, value, today, allowClear = false, onChange }: DayFieldProps) {
  const tomorrow = toDayKey(addDays(fromDayKey(today), 1));
  const inAWeek = toDayKey(addDays(fromDayKey(today), 7));
  const [pickerOpen, setPickerOpen] = useState(false);
  const move = (days: number) => onChange(toDayKey(addDays(fromDayKey(value ?? today), days)));

  return (
    <View className="gap-2">
      <SmallHeader className="text-ink-muted">{label}</SmallHeader>
      <View className="flex-row flex-wrap gap-2">
        {allowClear ? (
          <Chip label="Geen" selected={value === null} onPress={() => onChange(null)} />
        ) : null}
        <Chip label="Vandaag" selected={value === today} onPress={() => onChange(today)} />
        <Chip label="Morgen" selected={value === tomorrow} onPress={() => onChange(tomorrow)} />
        <Chip
          label="Over een week"
          selected={value === inAWeek}
          onPress={() => onChange(inAWeek)}
        />
      </View>
      <View className="flex-row items-center gap-3">
        <Arrow direction="back" onPress={() => move(-1)} />
        <Text className="min-w-28 text-center text-base">
          {value ? dueLabel(value, today) : 'Kies een dag'}
        </Text>
        <Arrow direction="forward" onPress={() => move(1)} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Kies uit kalender"
          onPress={() => setPickerOpen(true)}
          className="h-11 w-11 items-center justify-center rounded border border-line bg-surface-raised active:bg-line"
        >
          <CalendarDays size={22} color={palette.ink.DEFAULT} strokeWidth={2} />
        </Pressable>
      </View>
      {pickerOpen ? (
        <DatePickerDialog
          value={value}
          today={today}
          onSelect={(day) => {
            onChange(day);
            setPickerOpen(false);
          }}
          onClose={() => setPickerOpen(false)}
        />
      ) : null}
    </View>
  );
}
