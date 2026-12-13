import { format } from 'date-fns';
import { Briefcase, Check } from 'lucide-react-native';
import { Fragment } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import type { CalendarKind } from '@/features/calendar/calendarKind';
import type { AgendaItem } from '@/features/dashboard/daySchedule';
import { palette } from '@/theme/palette';

interface AgendaListProps {
  items: AgendaItem[];
  nowIndex: number;
  now: Date;
  /** Ids of the work todo lists; their todos get a briefcase. */
  workListIds: ReadonlySet<string>;
  onToggleTodo: (todoId: string, done: boolean) => void;
  onOpenTodo: (todoId: string) => void;
}

const MARK: Record<Exclude<CalendarKind, 'fixed'>, { fill: string; stroke: string }> = {
  appointment: { fill: palette.calendar.appointmentSoft, stroke: palette.calendar.appointment },
  sport: { fill: palette.calendar.sportSoft, stroke: palette.calendar.sport },
  vitesse: { fill: palette.calendar.vitesse, stroke: palette.calendar.vitesse },
};

const time = (date: Date) => format(date, 'HH:mm');

function NowLine({ now }: { now: Date }) {
  return (
    <View className="flex-row items-center gap-2.5 border-t border-line py-1">
      <Text className="w-12 font-engraved text-xs font-normal">{time(now)}</Text>
      <View className="h-px flex-1 bg-ink">
        <View className="absolute -left-1 -top-[3px] h-[7px] w-[7px] rounded-full bg-ink" />
      </View>
    </View>
  );
}

/** Today in order: overdue todos, appointments and timed todos, then todos without a time. */
export function AgendaList({
  items,
  nowIndex,
  now,
  workListIds,
  onToggleTodo,
  onOpenTodo,
}: AgendaListProps) {
  if (items.length === 0) {
    return (
      <Text className="border-t border-line py-3 font-geo text-sm font-normal text-ink-subtle">
        Niets gepland vandaag.
      </Text>
    );
  }
  return (
    <View>
      {items.map((item, index) => (
        <Fragment key={item.type === 'event' ? item.id : item.todo.id}>
          {index === nowIndex ? <NowLine now={now} /> : null}
          {item.type === 'event' ? (
            <View className="flex-row items-center gap-2.5 border-t border-line py-2">
              <Text
                className={`w-12 font-engraved text-sm font-normal ${item.isPast ? 'text-ink-faint' : 'text-ink-muted'}`}
              >
                {time(item.start)}
              </Text>
              <View className="flex-1">
                <Text
                  className={`font-geo text-base font-normal ${item.isPast ? 'text-ink-faint' : 'text-ink'}`}
                  numberOfLines={1}
                >
                  {item.title}
                </Text>
                <Text className="font-geo text-xs font-normal text-ink-subtle" numberOfLines={1}>
                  {`tot ${time(item.end)}${item.location ? `, ${item.location}` : ''}`}
                </Text>
              </View>
              <View className="w-5 items-center">
                <View
                  className="h-2.5 w-2.5 border"
                  style={{
                    backgroundColor: MARK[item.kind].fill,
                    borderColor: MARK[item.kind].stroke,
                  }}
                />
              </View>
            </View>
          ) : (
            <TodoLine
              item={item}
              isWork={workListIds.has(item.todo.list_id)}
              onToggle={() => onToggleTodo(item.todo.id, item.todo.completed_at === null)}
              onOpen={() => onOpenTodo(item.todo.id)}
            />
          )}
        </Fragment>
      ))}
      {nowIndex === items.length ? <NowLine now={now} /> : null}
    </View>
  );
}

interface TodoLineProps {
  item: Extract<AgendaItem, { type: 'todo' }>;
  isWork: boolean;
  onToggle: () => void;
  onOpen: () => void;
}

function TodoLine({ item, isWork, onToggle, onOpen }: TodoLineProps) {
  const done = item.todo.completed_at !== null;
  return (
    <View className="flex-row items-center gap-2.5 border-t border-line">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.todo.title} openen`}
        onPress={onOpen}
        className="flex-1 flex-row items-center gap-2.5 py-2.5"
      >
        <Text
          className={`w-12 font-engraved text-sm font-normal ${item.overdue ? 'text-danger-softFg' : item.at ? 'text-ink-muted' : 'text-ink-faint'}`}
        >
          {item.overdue ? 'te laat' : item.at ? time(item.at) : '–'}
        </Text>
        {isWork ? <Briefcase size={14} color={palette.accent.DEFAULT} strokeWidth={2} /> : null}
        <Text
          className={`flex-1 font-geo text-base font-normal ${done ? 'text-ink-faint line-through' : 'text-ink'}`}
          numberOfLines={2}
        >
          {item.todo.title}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done }}
        accessibilityLabel={item.todo.title}
        onPress={onToggle}
        hitSlop={12}
        className={`h-5 w-5 items-center justify-center rounded-full border ${done ? 'border-accent bg-accent' : 'border-line-strong'}`}
      >
        {done ? <Check size={12} color={palette.accent.fg} strokeWidth={3} /> : null}
      </Pressable>
    </View>
  );
}
