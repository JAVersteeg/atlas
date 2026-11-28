import { Plus } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';

import { Text } from '@/components/Text';
import { Caption } from '@/components/Typography';
import { RestTimer } from '@/features/fitness/components/RestTimer';
import { SetRow } from '@/features/fitness/components/SetRow';
import { Stepper } from '@/features/fitness/components/Stepper';
import {
  formatDuration,
  formatStepperKg,
  parseKg,
  parseReps,
  parseTimeInput,
  prefill,
  type Exercise,
  type ExerciseSet,
  type SetValues,
} from '@/features/fitness/sets';
import { palette } from '@/theme/palette';

const formatReps = (reps: number) => String(reps);

interface LogPanelProps {
  exercise: Exercise;
  day: string;
  /** All of the exercise's sets, oldest first. */
  sets: readonly ExerciseSet[];
  records: ReadonlySet<string>;
  note: string;
  isSaving: boolean;
  isTimerOpen: boolean;
  onCloseTimer: () => void;
  onAdd: (values: SetValues) => Promise<boolean>;
  onUpdate: (id: string, values: SetValues) => Promise<boolean>;
  onDelete: (id: string) => Promise<boolean>;
  onSaveNote: (text: string) => void;
}

/** The Loggen tab: steppers, save/clear (or update/delete for a tapped set), the day's sets. */
export function LogPanel({
  exercise,
  day,
  sets,
  records,
  note,
  isSaving,
  isTimerOpen,
  onCloseTimer,
  onAdd,
  onUpdate,
  onDelete,
  onSaveNote,
}: LogPanelProps) {
  const [values, setValues] = useState(() => prefill(sets, day));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showWeight, setShowWeight] = useState(!exercise.bodyweight || values.weightKg > 0);
  const [noteText, setNoteText] = useState(note);
  const daySets = useMemo(() => sets.filter((set) => set.day === day), [sets, day]);
  const update = (patch: Partial<SetValues>) =>
    setValues((previous) => ({ ...previous, ...patch }));

  const select = (set: ExerciseSet) => {
    if (set.id === selectedId) {
      setSelectedId(null);
      return;
    }
    setSelectedId(set.id);
    setValues((previous) => ({
      weightKg: set.weight_kg,
      reps: set.reps ?? previous.reps,
      seconds: set.seconds ?? previous.seconds,
    }));
    if (set.weight_kg > 0) setShowWeight(true);
  };

  const primary = async () => {
    const ok = selectedId ? await onUpdate(selectedId, values) : await onAdd(values);
    if (ok) setSelectedId(null);
  };

  const secondary = async () => {
    if (!selectedId) {
      setValues(prefill(sets, day));
      return;
    }
    if (await onDelete(selectedId)) setSelectedId(null);
  };

  // Bodyweight exercises tuck the weight stepper away; this gold link brings it back.
  const addWeight = showWeight ? undefined : (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Gewicht toevoegen"
      onPress={() => setShowWeight(true)}
      hitSlop={12}
      className="flex-row items-center gap-1 active:opacity-50"
    >
      <Plus size={16} color={palette.accent.DEFAULT} strokeWidth={2.5} />
      <Text className="text-sm font-semibold text-accent">gewicht</Text>
    </Pressable>
  );

  return (
    <ScrollView
      contentContainerClassName="gap-6 px-4 pb-10 pt-5"
      keyboardShouldPersistTaps="handled"
    >
      {isTimerOpen ? <RestTimer onClose={onCloseTimer} /> : null}

      {showWeight ? (
        <Stepper
          label={exercise.bodyweight ? 'Extra gewicht (kg)' : 'Gewicht (kg)'}
          value={values.weightKg}
          step={exercise.weight_step}
          min={0}
          format={formatStepperKg}
          parse={parseKg}
          keyboardType="decimal-pad"
          onChange={(weightKg) => update({ weightKg })}
        />
      ) : null}

      {exercise.kind === 'time' ? (
        <Stepper
          label="Tijd"
          value={values.seconds}
          step={5}
          min={5}
          format={formatDuration}
          parse={parseTimeInput}
          keyboardType="numbers-and-punctuation"
          onChange={(seconds) => update({ seconds })}
          labelAction={addWeight}
        />
      ) : (
        <Stepper
          label="Herhalingen"
          value={values.reps}
          step={1}
          min={1}
          format={formatReps}
          parse={parseReps}
          keyboardType="number-pad"
          onChange={(reps) => update({ reps })}
          labelAction={addWeight}
        />
      )}

      <View className="flex-row gap-3">
        <Pressable
          accessibilityRole="button"
          disabled={isSaving}
          onPress={() => void primary()}
          className={`h-12 flex-1 items-center justify-center rounded bg-accent active:bg-accent-strong ${isSaving ? 'opacity-60' : ''}`}
        >
          <Text className="font-semibold text-accent-fg">
            {selectedId ? 'Bijwerken' : 'Opslaan'}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          disabled={isSaving}
          onPress={() => void secondary()}
          className={`h-12 flex-1 items-center justify-center rounded border ${selectedId ? 'border-danger-line' : 'border-accent'}`}
        >
          <Text className={`font-semibold ${selectedId ? 'text-danger-softFg' : 'text-accent'}`}>
            {selectedId ? 'Verwijderen' : 'Wissen'}
          </Text>
        </Pressable>
      </View>

      {daySets.length > 0 ? (
        <View>
          {daySets.map((set, index) => (
            <SetRow
              key={set.id}
              number={index + 1}
              set={set}
              bodyweight={exercise.bodyweight}
              isRecord={records.has(set.id)}
              isSelected={set.id === selectedId}
              onPress={select}
            />
          ))}
        </View>
      ) : (
        <Caption className="text-center">Nog geen sets op deze dag.</Caption>
      )}

      <TextInput
        value={noteText}
        onChangeText={setNoteText}
        onBlur={() => onSaveNote(noteText)}
        multiline
        placeholder="Notitie…"
        placeholderTextColor={palette.ink.subtle}
        className="min-h-11 rounded border border-line bg-surface-muted px-3 py-2 font-sans text-base text-ink"
      />
    </ScrollView>
  );
}
