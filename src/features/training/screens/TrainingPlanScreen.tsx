import { useNavigation } from '@react-navigation/native';
import { addDays } from 'date-fns';
import { TextAlignStart } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import { Pressable, type ScrollViewInstance, TextInput, View } from 'react-native';

import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { SettingField, SettingRow } from '@/components/SettingRow';
import { Caption } from '@/components/Typography';
import { isOwnSport } from '@/features/calendar/calendarEvent';
import { useCalendarEvents } from '@/features/calendar/hooks/useCalendarEvents';
import { DatePickerDialog } from '@/features/todos/components/DatePickerDialog';
import { dueLabel } from '@/features/todos/dueLabel';
import { SportIcon } from '@/features/training/components/SportIcon';
import { SportPickerDialog } from '@/features/training/components/SportPickerDialog';
import { TrainingRow } from '@/features/training/components/TrainingRow';
import { TrainingScale } from '@/features/training/components/TrainingScale';
import { usePlannedTrainings } from '@/features/training/hooks/usePlannedTrainings';
import type { PlannedTraining } from '@/features/training/nextTrainings';
import { sportFromTitle, sportLabel } from '@/features/training/sports';
import { useToday } from '@/hooks/useToday';
import { fromDayKey, toDayKey } from '@/lib/days';
import { palette } from '@/theme/palette';
import type { Sport } from '@/types/database';

interface TrainingForm {
  /** The training being edited; null while planning a new one. */
  id: string | null;
  day: string;
  sport: Sport;
  name: string;
  description: string;
  eventId: string | null;
}

/** Plan trainings by day, optionally linked to the green sport event in the calendar. */
export function TrainingPlanScreen() {
  const navigation = useNavigation();
  const today = useToday();
  const scroll = useRef<ScrollViewInstance>(null);
  const { trainings, error, addTraining, updateTraining, removeTraining } =
    usePlannedTrainings(today);
  const calendar = useCalendarEvents(today, 15);
  const [form, setForm] = useState<TrainingForm>(() => ({
    id: null,
    day: toDayKey(addDays(fromDayKey(today), 1)),
    sport: 'kracht',
    name: '',
    description: '',
    eventId: null,
  }));
  const [showDescription, setShowDescription] = useState(false);
  const [picker, setPicker] = useState<'day' | 'sport' | null>(null);
  const update = (changes: Partial<TrainingForm>) =>
    setForm((previous) => ({ ...previous, ...changes }));
  const canSave = form.name.trim().length > 0;

  // Events another training is linked to are taken; the edited training keeps its own.
  const linkedIds = useMemo(
    () => new Set(trainings.flatMap((t) => (t.id !== form.id ? (t.calendar_event_id ?? []) : []))),
    [trainings, form.id],
  );
  const sportEvents = useMemo(
    () =>
      calendar.events.filter(
        (event) =>
          isOwnSport(event) &&
          !linkedIds.has(event.id) &&
          (event.all_day
            ? event.start_day === form.day
            : event.starts_at !== null && toDayKey(new Date(event.starts_at)) === form.day),
      ),
    [calendar.events, linkedIds, form.day],
  );

  const pickEvent = (id: string, title: string) => {
    if (form.eventId === id) {
      update({ eventId: null });
      return;
    }
    update({
      eventId: id,
      sport: sportFromTitle(title),
      ...(form.name.trim() ? {} : { name: title }),
    });
  };

  /** Empties the form for a new training; the day and sport stay for the next one. */
  const clear = () => {
    update({ id: null, name: '', description: '', eventId: null });
    setShowDescription(false);
  };

  const edit = (training: PlannedTraining) => {
    setForm({
      id: training.id,
      day: training.day,
      sport: training.sport,
      name: training.name,
      description: training.description ?? '',
      eventId: training.calendar_event_id,
    });
    setShowDescription(training.description !== null);
    scroll.current?.scrollTo({ y: 0 });
  };

  const save = async () => {
    const payload = {
      day: form.day,
      sport: form.sport,
      name: form.name.trim(),
      description: form.description.trim() || null,
      calendar_event_id: form.eventId,
    };
    const stored = form.id ? await updateTraining(form.id, payload) : await addTraining(payload);
    if (stored) clear();
  };

  const remove = (id: string) => {
    if (id === form.id) clear();
    void removeTraining(id);
  };

  const message = error ?? calendar.error;

  return (
    <Screen title="Trainingen" onBack={navigation.goBack} scrollRef={scroll} roomBelow>
      <TrainingScale trainings={trainings} day={form.day} today={today} />
      <View>
        <SettingRow
          label="Dag"
          value={dueLabel(form.day, today)}
          onPress={() => setPicker('day')}
        />
        <SettingRow
          label="Sport"
          value={sportLabel(form.sport)}
          icon={<SportIcon sport={form.sport} size={17} color={palette.calendar.sport} />}
          onPress={() => setPicker('sport')}
        />
        <SettingField label="Naam">
          <TextInput
            accessibilityLabel="Naam"
            className="h-[46px] flex-1 p-0 font-sans text-base text-ink"
            placeholder="Geef je training een naam..."
            placeholderTextColor={palette.ink.subtle}
            value={form.name}
            onChangeText={(name) => update({ name })}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Beschrijving"
            accessibilityState={{ expanded: showDescription }}
            onPress={() => setShowDescription((shown) => !shown)}
            className="-mr-3 h-11 w-11 items-center justify-center active:opacity-60"
          >
            <TextAlignStart
              size={17}
              color={
                showDescription || form.description.trim()
                  ? palette.accent.DEFAULT
                  : palette.ink.subtle
              }
              strokeWidth={1.5}
            />
          </Pressable>
        </SettingField>
        {showDescription ? (
          <SettingField label="Beschrijving">
            <TextInput
              accessibilityLabel="Beschrijving"
              className="min-h-[72px] flex-1 px-0 py-3 font-sans text-base text-ink"
              placeholder="Sets, afstand, route…"
              placeholderTextColor={palette.ink.subtle}
              value={form.description}
              onChangeText={(description) => update({ description })}
              multiline
              textAlignVertical="top"
            />
          </SettingField>
        ) : null}
        {sportEvents.length > 0 ? (
          <SettingField label="Agenda">
            <View className="flex-1 flex-row flex-wrap gap-2 py-2">
              {sportEvents.map((event) => (
                <Chip
                  key={event.id}
                  label={event.title || 'Sport'}
                  selected={form.eventId === event.id}
                  onPress={() => pickEvent(event.id, event.title)}
                />
              ))}
            </View>
          </SettingField>
        ) : null}
      </View>

      {message ? <Caption className="text-danger-softFg">{message}</Caption> : null}
      <View className="flex-row gap-3">
        <Button
          label={form.id ? 'Training opslaan' : 'Training plannen'}
          disabled={!canSave}
          onPress={() => void save()}
          className="flex-1"
        />
        {form.id ? <Button label="Annuleren" variant="quiet" onPress={clear} /> : null}
      </View>

      <View>
        <SectionHeader title="Gepland" />
        {trainings.length === 0 ? (
          <Caption className="pt-3">Nog niets gepland.</Caption>
        ) : (
          trainings.map((training) => (
            <TrainingRow
              key={training.id}
              training={training}
              isEditing={training.id === form.id}
              onEdit={() => edit(training)}
              onRemove={() => remove(training.id)}
            />
          ))
        )}
      </View>

      {picker === 'day' ? (
        <DatePickerDialog
          quick
          value={form.day}
          today={today}
          onSelect={(day) => {
            // Another day has other events to link to.
            if (day !== form.day) update({ day, eventId: null });
            setPicker(null);
          }}
          onClose={() => setPicker(null)}
        />
      ) : null}
      {picker === 'sport' ? (
        <SportPickerDialog
          value={form.sport}
          onSelect={(sport) => {
            update({ sport });
            setPicker(null);
          }}
          onClose={() => setPicker(null)}
        />
      ) : null}
    </Screen>
  );
}
