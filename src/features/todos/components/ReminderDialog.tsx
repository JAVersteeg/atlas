import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { Dialog } from '@/components/Dialog';
import { OptionRow } from '@/components/OptionRow';
import { Text } from '@/components/Text';
import { Caption, SectionTitle } from '@/components/Typography';
import { DatePickerDialog } from '@/features/todos/components/DatePickerDialog';
import { TimeField } from '@/features/todos/components/TimeField';
import { dueLabel } from '@/features/todos/dueLabel';
import {
  DEFAULT_REMINDER_TIME,
  reminderDayChoices,
  type ReminderMode,
  type TodoFormValues,
} from '@/features/todos/todoForm';

type ReminderValues = Pick<
  TodoFormValues,
  'dueDate' | 'reminderMode' | 'reminderDate' | 'reminderTime'
>;

interface ReminderDialogProps {
  values: ReminderValues;
  today: string;
  onChange: (changes: Partial<ReminderValues>) => void;
  onClose: () => void;
}

const CHOICES: { mode: ReminderMode; label: string }[] = [
  { mode: 'auto', label: `Op de dag zelf, ${DEFAULT_REMINDER_TIME}` },
  { mode: 'custom', label: 'Eigen tijdstip' },
  { mode: 'off', label: 'Geen' },
];

/** Picks when to be reminded: on the due day, at a time of your own, or never. */
export function ReminderDialog({ values, today, onChange, onClose }: ReminderDialogProps) {
  const [dayPickerOpen, setDayPickerOpen] = useState(false);
  const custom = values.reminderMode === 'custom';

  function choose(mode: ReminderMode) {
    if (mode === 'custom') {
      onChange({ reminderMode: mode, ...(values.reminderDate ? {} : { reminderDate: today }) });
      return;
    }
    onChange({ reminderMode: mode });
    onClose();
  }

  return (
    <Dialog onClose={onClose}>
      <SectionTitle>Herinnering</SectionTitle>
      <View>
        {CHOICES.map(({ mode, label }) => (
          <OptionRow
            key={mode}
            label={label}
            selected={values.reminderMode === mode}
            onPress={() => choose(mode)}
          />
        ))}
      </View>
      {values.reminderMode === 'auto' && !values.dueDate ? (
        <Caption>Kies een einddatum om op die dag een herinnering te krijgen.</Caption>
      ) : null}
      {custom ? (
        <View className="gap-4">
          <View className="flex-row flex-wrap gap-2">
            {reminderDayChoices(today, values.dueDate).map(({ key, label, day }) => (
              <Chip
                key={key}
                label={label}
                disabled={day === null}
                selected={day !== null && values.reminderDate === day}
                onPress={() => day && onChange({ reminderDate: day })}
              />
            ))}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Kies een dag"
            onPress={() => setDayPickerOpen(true)}
            className="min-h-12 flex-row items-center gap-2.5 border-y border-line py-2.5 active:bg-line"
          >
            <Text className="w-16 font-display text-sm text-ink-muted">Dag</Text>
            <Text className="flex-1 text-base">
              {values.reminderDate ? dueLabel(values.reminderDate, today) : 'Kies een dag'}
            </Text>
          </Pressable>
          <TimeField
            label="Om"
            value={values.reminderTime}
            onChange={(reminderTime) => onChange({ reminderTime })}
          />
          <Button label="Klaar" onPress={onClose} />
        </View>
      ) : null}
      {dayPickerOpen ? (
        <DatePickerDialog
          value={values.reminderDate}
          today={today}
          onSelect={(reminderDate) => {
            onChange({ reminderDate });
            setDayPickerOpen(false);
          }}
          onClose={() => setDayPickerOpen(false)}
        />
      ) : null}
    </Dialog>
  );
}
