import { Plus, X } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';

import { Dialog } from '@/components/Dialog';
import { Text } from '@/components/Text';
import { Caption, SectionTitle } from '@/components/Typography';
import {
  DEFAULT_HABIT_REMINDER_TIME,
  HABIT_REMINDER_BODY,
  MAX_HABIT_REMINDERS,
} from '@/features/habits/habitReminders';
import { useHabitReminders } from '@/features/habits/hooks/useHabitReminders';
import { TimeField } from '@/features/todos/components/TimeField';
import { palette } from '@/theme/palette';

interface HabitRemindersModalProps {
  onClose: () => void;
}

/** Sets the times of day the phone reminds you to fill in your habits. */
export function HabitRemindersModal({ onClose }: HabitRemindersModalProps) {
  const { reminders, allowed, isLoading, error, add, remove, openSettings } = useHabitReminders();
  const [adding, setAdding] = useState(false);
  const [time, setTime] = useState(DEFAULT_HABIT_REMINDER_TIME);
  const [label, setLabel] = useState('');
  const full = reminders.length >= MAX_HABIT_REMINDERS;

  async function submit() {
    if (!(await add(time, label))) return;
    setAdding(false);
    setLabel('');
  }

  return (
    <Dialog onClose={onClose}>
      <SectionTitle>Herinneringen</SectionTitle>
      {!allowed && reminders.length > 0 ? (
        <View className="gap-2 rounded border border-danger-line bg-danger-soft p-3">
          <Text className="text-danger-softFg">
            Meldingen staan uit, dus je krijgt geen herinneringen.
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={openSettings}
            className="h-11 items-center justify-center rounded bg-accent"
          >
            <Text className="font-semibold text-accent-fg">Open instellingen</Text>
          </Pressable>
        </View>
      ) : null}
      {isLoading ? (
        <ActivityIndicator color={palette.accent.DEFAULT} className="py-4" />
      ) : reminders.length === 0 && !adding ? (
        <Caption>
          Geen herinneringen. Voeg een tijdstip toe om dagelijks een melding te krijgen.
        </Caption>
      ) : (
        <View>
          {reminders.map((reminder) => (
            <View
              key={reminder.time}
              className="min-h-12 flex-row items-center gap-3 border-t border-line py-2"
            >
              <Text className="font-metric text-xl" style={{ fontVariant: ['tabular-nums'] }}>
                {reminder.time}
              </Text>
              <Text numberOfLines={1} className="flex-1 text-ink-muted">
                {reminder.label || HABIT_REMINDER_BODY}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Herinnering van ${reminder.time} verwijderen`}
                onPress={() => void remove(reminder.time)}
                className="h-11 w-11 items-center justify-center"
              >
                <X size={20} color={palette.ink.muted} strokeWidth={2} />
              </Pressable>
            </View>
          ))}
        </View>
      )}
      {adding ? (
        <View className="gap-4 border-t border-line pt-4">
          <TimeField label="Om" value={time} onChange={setTime} />
          <TextInput
            className="h-11 rounded border border-line bg-surface px-3 font-sans text-base text-ink"
            placeholder="Tekst (optioneel)"
            placeholderTextColor={palette.ink.subtle}
            value={label}
            onChangeText={setLabel}
            onSubmitEditing={submit}
            returnKeyType="done"
          />
        </View>
      ) : null}
      {error ? <Caption className="text-danger-softFg">{error}</Caption> : null}
      <View className="flex-row justify-end gap-2">
        {adding ? (
          <>
            <Pressable
              accessibilityRole="button"
              onPress={() => setAdding(false)}
              className="h-11 justify-center rounded px-4"
            >
              <Text className="text-ink-muted">Annuleren</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={submit}
              className="h-11 justify-center rounded bg-accent px-4"
            >
              <Text className="font-semibold text-accent-fg">Toevoegen</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              className="h-11 justify-center rounded px-4"
            >
              <Text className="text-ink-muted">Sluiten</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={full}
              onPress={() => setAdding(true)}
              className={`h-11 flex-1 flex-row items-center justify-center gap-2 rounded bg-accent px-4 ${full ? 'opacity-40' : ''}`}
            >
              <Plus size={18} color={palette.accent.fg} strokeWidth={2.5} />
              <Text className="font-semibold text-accent-fg">
                {full ? `Maximaal ${MAX_HABIT_REMINDERS}` : 'Tijdstip toevoegen'}
              </Text>
            </Pressable>
          </>
        )}
      </View>
    </Dialog>
  );
}
