import { useMemo } from 'react';
import { FlatList, View } from 'react-native';

import { SectionHeader } from '@/components/SectionHeader';
import { Caption } from '@/components/Typography';
import { SetRow } from '@/features/fitness/components/SetRow';
import { dayLabel, groupByDay, type ExerciseSet } from '@/features/fitness/sets';

interface HistoryPanelProps {
  bodyweight: boolean;
  sets: readonly ExerciseSet[];
  records: ReadonlySet<string>;
  notes: Readonly<Record<string, string>>;
  today: string;
}

/** The Historie tab: every session, newest first, with its sets, trophies and note. */
export function HistoryPanel({ bodyweight, sets, records, notes, today }: HistoryPanelProps) {
  const sessions = useMemo(() => groupByDay(sets), [sets]);

  return (
    <FlatList
      data={sessions}
      keyExtractor={(session) => session.day}
      contentContainerClassName="pb-10"
      ListEmptyComponent={<Caption className="px-5 pt-5">Nog geen geschiedenis.</Caption>}
      renderItem={({ item: session }) => (
        <View className="pb-3">
          <SectionHeader title={dayLabel(session.day, today)} className="mx-5" />
          <View className="px-5 pt-1.5">
            {session.sets.map((set) => (
              <SetRow
                key={set.id}
                set={set}
                bodyweight={bodyweight}
                isRecord={records.has(set.id)}
                divided={false}
              />
            ))}
            {notes[session.day] ? <Caption className="mt-2">{notes[session.day]}</Caption> : null}
          </View>
        </View>
      )}
    />
  );
}
