import { useMemo } from 'react';
import { FlatList, View } from 'react-native';

import { SectionBand } from '@/components/SectionBand';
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

/** The Geschiedenis tab: every session, newest first, with its sets, trophies and note. */
export function HistoryPanel({ bodyweight, sets, records, notes, today }: HistoryPanelProps) {
  const sessions = useMemo(() => groupByDay(sets), [sets]);

  return (
    <FlatList
      data={sessions}
      keyExtractor={(session) => session.day}
      contentContainerClassName="pb-10"
      ListEmptyComponent={<Caption className="pt-5 text-center">Nog geen geschiedenis.</Caption>}
      renderItem={({ item: session }) => (
        <View className="pb-3">
          <SectionBand title={dayLabel(session.day, today)} />
          <View className="px-4 pt-1.5">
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
