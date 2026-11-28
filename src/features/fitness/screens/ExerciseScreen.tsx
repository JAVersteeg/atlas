import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Settings2, Timer } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { SegmentedControl } from '@/components/SegmentedControl';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Caption } from '@/components/Typography';
import { ExerciseEditModal } from '@/features/fitness/components/ExerciseEditModal';
import { HistoryPanel } from '@/features/fitness/components/HistoryPanel';
import { LogPanel } from '@/features/fitness/components/LogPanel';
import { useExerciseLog } from '@/features/fitness/hooks/useExerciseLog';
import { recordSetIds } from '@/features/fitness/records';
import { useToday } from '@/hooks/useToday';
import type { RootStackParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

type ExerciseScreenProps = NativeStackScreenProps<RootStackParamList, 'Exercise'>;
type Tab = 'log' | 'history';

const TABS: readonly { value: Tab; label: string }[] = [
  { value: 'log', label: 'Loggen' },
  { value: 'history', label: 'Geschiedenis' },
];

/** One exercise on one day: log sets (FitNotes' Track screen) or browse its history. */
export function ExerciseScreen({ navigation, route }: ExerciseScreenProps) {
  const { exerciseId, name, day } = route.params;
  const today = useToday();
  const log = useExerciseLog(exerciseId);
  const { exercise, sets, notes, isLoading, isSaving, error } = log;
  const bodyweight = exercise?.bodyweight ?? false;
  const records = useMemo(() => recordSetIds(sets, bodyweight), [sets, bodyweight]);
  const [tab, setTab] = useState<Tab>('log');
  const [isTimerOpen, setIsTimerOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);

  return (
    <View className="flex-1 bg-surface">
      <ScreenHeader
        title={exercise?.name ?? name}
        onBack={navigation.goBack}
        actions={
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Rusttimer"
              onPress={() => {
                setTab('log');
                setIsTimerOpen((open) => !open);
              }}
              className="h-11 w-11 items-center justify-center"
            >
              <Timer size={22} color={palette.white} strokeWidth={2} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Oefening bewerken"
              onPress={() => setIsEditing(true)}
              className="h-11 w-11 items-center justify-center"
            >
              <Settings2 size={22} color={palette.white} strokeWidth={2} />
            </Pressable>
          </>
        }
      />
      <SegmentedControl options={TABS} value={tab} onChange={setTab} />
      {error ? <Caption className="px-4 pt-3 text-danger-softFg">{error}</Caption> : null}
      {isLoading ? (
        <ActivityIndicator color={palette.accent.DEFAULT} className="py-10" />
      ) : !exercise ? null : tab === 'log' ? (
        <LogPanel
          // A changed type or bodyweight flag starts the steppers afresh.
          key={`${exercise.kind}-${exercise.bodyweight}`}
          exercise={exercise}
          day={day}
          sets={sets}
          records={records}
          note={notes[day] ?? ''}
          isSaving={isSaving}
          isTimerOpen={isTimerOpen}
          onCloseTimer={() => setIsTimerOpen(false)}
          onAdd={(values) => log.addSet(day, values)}
          onUpdate={log.updateSet}
          onDelete={log.deleteSet}
          onSaveNote={(text) => void log.saveNote(day, text)}
        />
      ) : (
        <HistoryPanel
          bodyweight={exercise.bodyweight}
          sets={sets}
          records={records}
          notes={notes}
          today={today}
        />
      )}

      {isEditing && exercise ? (
        <ExerciseEditModal
          title="Oefening bewerken"
          initial={{
            name: exercise.name,
            category: exercise.category,
            kind: exercise.kind,
            bodyweight: exercise.bodyweight,
            weight_step: exercise.weight_step,
          }}
          isSaving={isSaving}
          onSave={(fields) =>
            void log.updateExercise(fields).then((ok) => ok && setIsEditing(false))
          }
          onClose={() => setIsEditing(false)}
        />
      ) : null}
    </View>
  );
}
