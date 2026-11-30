import { useNavigation } from '@react-navigation/native';
import { addDays } from 'date-fns';
import { Trash2 } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { Chip } from '@/components/Chip';
import { Screen } from '@/components/Screen';
import { SectionCard } from '@/components/SectionCard';
import { Text } from '@/components/Text';
import { Caption, SmallHeader } from '@/components/Typography';
import { isOwnSport } from '@/features/calendar/calendarEvent';
import { useCalendarEvents } from '@/features/calendar/hooks/useCalendarEvents';
import { DayField } from '@/features/todos/components/DayField';
import { dueLabel } from '@/features/todos/dueLabel';
import { SportIcon } from '@/features/training/components/SportIcon';
import { usePlannedTrainings } from '@/features/training/hooks/usePlannedTrainings';
import { SPORTS, sportFromTitle } from '@/features/training/sports';
import { useToday } from '@/hooks/useToday';
import { fromDayKey, toDayKey } from '@/lib/days';
import { palette } from '@/theme/palette';
import type { Sport } from '@/types/database';

const INPUT_CLASS =
  'h-12 rounded border border-line bg-surface-muted px-3 font-sans text-base text-ink';

/** Plan trainings by day, optionally linked to the green sport event in the calendar. */
export function TrainingPlanScreen() {
  const navigation = useNavigation();
  const today = useToday();
  const { trainings, error, addTraining, removeTraining } = usePlannedTrainings(today);
  const calendar = useCalendarEvents(today, 15);
  const [day, setDay] = useState(() => toDayKey(addDays(fromDayKey(today), 1)));
  const [sport, setSport] = useState<Sport>('kracht');
  const [name, setName] = useState('');
  const [eventId, setEventId] = useState<string | null>(null);

  const linkedIds = useMemo(
    () => new Set(trainings.map((t) => t.calendar_event_id).filter(Boolean)),
    [trainings],
  );
  const sportEvents = useMemo(
    () =>
      calendar.events.filter(
        (event) =>
          isOwnSport(event) &&
          !linkedIds.has(event.id) &&
          (event.all_day
            ? event.start_day === day
            : event.starts_at !== null && toDayKey(new Date(event.starts_at)) === day),
      ),
    [calendar.events, linkedIds, day],
  );

  const pickEvent = (id: string, title: string) => {
    if (eventId === id) {
      setEventId(null);
      return;
    }
    setEventId(id);
    setSport(sportFromTitle(title));
    if (!name.trim()) setName(title);
  };

  const save = async () => {
    if (!name.trim()) return;
    const stored = await addTraining({ day, sport, name: name.trim(), calendar_event_id: eventId });
    if (stored) {
      setName('');
      setEventId(null);
    }
  };

  return (
    <Screen
      title="Trainingen"
      onBack={navigation.goBack}
      footer={
        <>
          {(error ?? calendar.error) ? (
            <Caption className="text-danger-softFg">{error ?? calendar.error}</Caption>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !name.trim() }}
            onPress={() => void save()}
            className={`h-12 items-center justify-center rounded ${name.trim() ? 'bg-accent' : 'bg-surface-raised'}`}
          >
            <Text className={`font-semibold ${name.trim() ? 'text-accent-fg' : 'text-ink-faint'}`}>
              Training plannen
            </Text>
          </Pressable>
        </>
      }
    >
      <DayField
        label="Dag"
        value={day}
        today={today}
        onChange={(next) => {
          if (next) setDay(next);
          setEventId(null);
        }}
      />

      <View className="gap-2">
        <SmallHeader className="text-ink-muted">Sport</SmallHeader>
        <View className="flex-row flex-wrap gap-2">
          {SPORTS.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={sport === option.value}
              onPress={() => setSport(option.value)}
            />
          ))}
        </View>
      </View>

      <TextInput
        accessibilityLabel="Naam"
        className={INPUT_CLASS}
        placeholder="Naam, bijvoorbeeld Push of Herstelloop"
        placeholderTextColor={palette.ink.subtle}
        value={name}
        onChangeText={setName}
      />

      {sportEvents.length > 0 ? (
        <View className="gap-2">
          <SmallHeader className="text-ink-muted">Koppelen aan je agenda</SmallHeader>
          <View className="flex-row flex-wrap gap-2">
            {sportEvents.map((event) => (
              <Chip
                key={event.id}
                label={event.title || 'Sport'}
                selected={eventId === event.id}
                onPress={() => pickEvent(event.id, event.title)}
              />
            ))}
          </View>
        </View>
      ) : null}

      <View className="gap-2">
        <SmallHeader className="text-ink-muted">Gepland</SmallHeader>
        {trainings.length === 0 ? (
          <Caption>Nog niets gepland.</Caption>
        ) : (
          <SectionCard padding="" className="overflow-hidden">
            {trainings.map((training, index) => (
              <View
                key={training.id}
                className={`flex-row items-center gap-3 pl-4 ${index > 0 ? 'border-t border-line' : ''}`}
              >
                <SportIcon sport={training.sport} color={palette.calendar.sport} />
                <View className="flex-1 py-3">
                  <Text numberOfLines={1}>{training.name}</Text>
                  <Caption>
                    {dueLabel(training.day, today)}
                    {training.calendar_event_id ? ', in je agenda' : ''}
                  </Caption>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${training.name} verwijderen`}
                  onPress={() => void removeTraining(training.id)}
                  className="h-12 w-12 items-center justify-center"
                >
                  <Trash2 size={18} color={palette.ink.subtle} strokeWidth={2} />
                </Pressable>
              </View>
            ))}
          </SectionCard>
        )}
      </View>
    </Screen>
  );
}
