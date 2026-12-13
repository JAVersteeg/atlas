import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { format, getISOWeek } from 'date-fns';
import { nl } from 'date-fns/locale';
import { useCallback, useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/Text';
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
import { useTodoLists } from '@/features/todos/hooks/useTodoLists';
import { useTodos } from '@/features/todos/hooks/useTodos';
import { LIST_WORK } from '@/features/todos/notionImport';
import { useNow } from '@/hooks/useNow';
import { useToday } from '@/hooks/useToday';
import { fromDayKey } from '@/lib/days';
import type { RootStackParamList } from '@/navigation/types';

/** Calendar days loaded: today plus the two weeks the next training may be in. */
const CALENDAR_DAYS = 15;

export function DashboardScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const now = useNow();
  const { todos, reload, setDone, error: todoError } = useTodos();
  const calendar = useCalendarEvents(today, CALENDAR_DAYS);
  const { trainings, error: trainingError } = usePlannedTrainings(today);
  const { lists, reload: reloadLists } = useTodoLists();
  const mail = useMailSummary();
  const tooltip = useTooltipSelection();

  useFocusEffect(
    useCallback(() => {
      void reload();
      void reloadLists();
    }, [reload, reloadLists]),
  );

  const workListIds = useMemo(
    () => new Set(lists.filter((list) => list.name === LIST_WORK).map((list) => list.id)),
    [lists],
  );

  const schedule = useMemo(
    () => buildDaySchedule({ events: calendar.events, todos, today, now }),
    [calendar.events, todos, today, now],
  );
  const training = useMemo(
    () => nextTrainings(trainings, calendar.events, today),
    [trainings, calendar.events, today],
  );
  const notes = schedule.notes.filter((note) => !calendar.dismissed.has(note.id));
  const error = todoError ?? calendar.error ?? trainingError ?? mail.error;

  const date = fromDayKey(today);
  const weekday = format(date, 'EEEE', { locale: nl });

  return (
    <View className="flex-1 bg-surface" {...tooltip.closeOnTouch}>
      <View
        className="flex-row items-end justify-between px-5 pb-1"
        style={{ paddingTop: insets.top + 16 }}
      >
        <Text className="font-engraved text-3xl font-normal">
          {weekday.charAt(0).toUpperCase() + weekday.slice(1)}
        </Text>
        <View className="items-end pb-1">
          <Text className="font-geo text-sm font-normal text-ink-subtle">
            {format(date, 'd MMMM', { locale: nl })}
          </Text>
          <Text className="font-geo text-sm font-normal text-ink-subtle">
            Week {getISOWeek(date)}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerClassName="gap-3 px-5 pb-8 pt-2">
        <DayNotes notes={notes} onDismiss={(id) => void calendar.dismiss(id)} />
        <DayScale
          blocks={schedule.blocks}
          todoMarks={schedule.todoMarks}
          now={hourOfDay(now, today)}
          selectedId={tooltip.selectedId}
          onSelect={tooltip.select}
          onClose={tooltip.close}
        />

        <View className="flex-row border-y border-accent-softLine py-2">
          <Count value={schedule.openCount} label="taken" />
          <View className="w-px bg-line" />
          <Count value={schedule.overdueCount} label="te laat" late={schedule.overdueCount > 0} />
        </View>

        <View>
          <Text className="mb-0.5 font-engraved text-lg font-normal">Vandaag</Text>
          <AgendaList
            items={schedule.agenda}
            nowIndex={schedule.nowIndex}
            now={now}
            workListIds={workListIds}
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
    </View>
  );
}

interface CountProps {
  value: number;
  label: string;
  late?: boolean;
}

function Count({ value, label, late = false }: CountProps) {
  return (
    <View className="flex-1 flex-row items-baseline justify-center gap-1.5">
      <Text
        className={`font-engraved text-xl font-normal ${late ? 'text-danger-softFg' : 'text-ink'}`}
      >
        {value}
      </Text>
      <Text className="font-geo text-xs font-normal text-ink-subtle">{label}</Text>
    </View>
  );
}
