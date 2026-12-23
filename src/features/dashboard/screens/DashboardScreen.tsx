import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { addDays, format, getISOWeek } from 'date-fns';
import { nl } from 'date-fns/locale';
import { useCallback, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';

import { ScreenHeader } from '@/components/ScreenHeader';
import { Switcher } from '@/components/Switcher';
import { Caption } from '@/components/Typography';
import { useCalendarEvents } from '@/features/calendar/hooks/useCalendarEvents';
import { AgendaList } from '@/features/dashboard/components/AgendaList';
import { DashboardFooter } from '@/features/dashboard/components/DashboardFooter';
import { DayNotes } from '@/features/dashboard/components/DayNotes';
import { DayScale } from '@/features/dashboard/components/DayScale';
import { buildDaySchedule, hourOfDay } from '@/features/dashboard/daySchedule';
import { useMailSummary } from '@/features/dashboard/hooks/useMailSummary';
import { useTooltipSelection } from '@/features/dashboard/hooks/useTooltipSelection';
import { usePlannedTrainings } from '@/features/training/hooks/usePlannedTrainings';
import { nextTrainings } from '@/features/training/nextTrainings';
import { useTodos } from '@/features/todos/hooks/useTodos';
import { useNow } from '@/hooks/useNow';
import { useToday } from '@/hooks/useToday';
import { capitalize, fromDayKey, toDayKey } from '@/lib/days';
import type { RootStackParamList } from '@/navigation/types';

/** Calendar days loaded: today plus the two weeks you can page ahead. */
const CALENDAR_DAYS = 15;
const LAST_OFFSET = CALENDAR_DAYS - 1;

/** How far a sideways swipe has to travel to change the day. */
const SWIPE_DISTANCE = 48;

/** "Vandaag", "Morgen", or the weekday after that. */
function dayTitle(offset: number, date: Date): string {
  if (offset === 0) return 'Vandaag';
  if (offset === 1) return 'Morgen';
  return capitalize(format(date, 'EEEE', { locale: nl }));
}

/** One day at a glance: its scale and agenda, with mail and the next training under it. */
export function DashboardScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const today = useToday();
  const now = useNow();
  // Days ahead of today, so the screen moves along when midnight passes.
  const [offset, setOffset] = useState(0);
  const { todos, reload, setDone, error: todoError } = useTodos();
  const calendar = useCalendarEvents(today, CALENDAR_DAYS);
  const { trainings, error: trainingError } = usePlannedTrainings(today);
  const mail = useMailSummary();
  const tooltip = useTooltipSelection();

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const day = toDayKey(addDays(fromDayKey(today), offset));
  const schedule = useMemo(
    () => buildDaySchedule({ events: calendar.events, todos, day, today, now }),
    [calendar.events, todos, day, today, now],
  );
  const training = useMemo(
    () => nextTrainings(trainings, calendar.events, today),
    [trainings, calendar.events, today],
  );
  const notes = schedule.notes.filter((note) => !calendar.dismissed.has(note.id));
  const error = todoError ?? calendar.error ?? trainingError ?? mail.error;

  const date = fromDayKey(day);
  const goTo = (next: number) => {
    tooltip.close();
    setOffset(Math.min(LAST_OFFSET, Math.max(0, next)));
  };
  const swipe = usePanGesture({
    runOnJS: true,
    activeOffsetX: [-24, 24],
    failOffsetY: [-16, 16],
    onDeactivate: ({ translationX }) => {
      if (Math.abs(translationX) >= SWIPE_DISTANCE) goTo(offset + (translationX < 0 ? 1 : -1));
    },
  });

  return (
    <View className="flex-1 bg-surface" {...tooltip.closeOnTouch}>
      <ScreenHeader
        title={capitalize(format(date, 'EEEE d MMMM', { locale: nl }))}
        aside={`Week ${getISOWeek(date)}`}
      />
      <GestureDetector gesture={swipe}>
        <ScrollView contentContainerClassName="gap-2.5 px-5 pb-10 pt-1">
          <DayNotes notes={notes} onDismiss={(id) => void calendar.dismiss(id)} />
          <DayScale
            blocks={schedule.blocks}
            todoMarks={schedule.todoMarks}
            now={offset === 0 ? hourOfDay(now, today) : null}
            selectedId={tooltip.selectedId}
            onSelect={tooltip.select}
            onClose={tooltip.close}
          />
          <View>
            <Switcher
              label={dayTitle(offset, date)}
              previousLabel="Vorige dag"
              nextLabel="Volgende dag"
              onPrevious={offset > 0 ? () => goTo(offset - 1) : undefined}
              onNext={offset < LAST_OFFSET ? () => goTo(offset + 1) : undefined}
              onPressLabel={() => goTo(0)}
            />
            <AgendaList
              items={schedule.agenda}
              nowIndex={schedule.nowIndex}
              now={now}
              onToggleTodo={(todoId, done) => void setDone(todoId, done)}
              onOpenTodo={(todoId) => navigation.navigate('TodoEdit', { todoId })}
            />
          </View>
          <DashboardFooter
            flagged={mail.flagged}
            unread={mail.unread}
            training={training}
            today={today}
            onOpenMail={(messageId) => navigation.navigate('EmailMessage', { messageId })}
            onOpenInbox={() => navigation.navigate('Tabs', { screen: 'E-mail' })}
            onOpenTrainings={() => navigation.navigate('Trainingen')}
          />
          {error ? <Caption className="text-danger-softFg">{error}</Caption> : null}
        </ScrollView>
      </GestureDetector>
    </View>
  );
}
