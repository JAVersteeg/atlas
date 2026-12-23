import { Plus } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';

import { Button } from '@/components/Button';
import { Text } from '@/components/Text';
import { Caption } from '@/components/Typography';
import { RestTimer } from '@/features/fitness/components/RestTimer';
import { SetRow } from '@/features/fitness/components/SetRow';
import { Stepper } from '@/features/fitness/components/Stepper';
import { WeightRuler } from '@/features/fitness/components/WeightRuler';
import {
  formatDuration,
  formatStepperKg,
  lastTopWeight,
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

/** The Log tab: steppers, save/clear (or update/delete for a tapped set), the day's sets. */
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
  const lastWeight = useMemo(() => lastTopWeight(sets, day), [sets, day]);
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
      <Plus size={14} color={palette.accent.DEFAULT} strokeWidth={1.5} />
      <Text className="text-xs text-accent-softFg">gewicht</Text>
    </Pressable>
  );

  return (
    <ScrollView
      contentContainerClassName="gap-6 px-5 pb-10 pt-6"
      keyboardShouldPersistTaps="handled"
    >
      {isTimerOpen ? <RestTimer onClose={onCloseTimer} /> : null}

      {showWeight ? (
        <View className="gap-3">
          <Stepper
            label={exercise.bodyweight ? 'Extra gewicht' : 'Gewicht'}
            unit="kg"
            aside={lastWeight === null ? undefined : `vorige keer ${formatStepperKg(lastWeight)}`}
            value={values.weightKg}
            step={exercise.weight_step}
            min={0}
            format={formatStepperKg}
            parse={parseKg}
            keyboardType="decimal-pad"
            onChange={(weightKg) => update({ weightKg })}
          />
          <WeightRuler value={values.weightKg} last={lastWeight} />
        </View>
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
          unit="reps"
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
        <Button
          label={selectedId ? 'Bijwerken' : 'Opslaan'}
          disabled={isSaving}
          onPress={() => void primary()}
          className="flex-1"
        />
        <Button
          label={selectedId ? 'Verwijderen' : 'Wissen'}
          variant={selectedId ? 'danger' : 'quiet'}
          disabled={isSaving}
          onPress={() => void secondary()}
          className="flex-1"
        />
      </View>

      <View>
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
          <Caption className="pb-3">Nog geen sets op deze dag.</Caption>
        )}

        <TextInput
          value={noteText}
          onChangeText={setNoteText}
          onBlur={() => onSaveNote(noteText)}
          multiline
          placeholder="Notitie toevoegen"
          placeholderTextColor={palette.ink.subtle}
          className="min-h-[46px] border-t border-line px-0 py-3 font-sans text-base text-ink"
        />
      </View>
    </ScrollView>
  );
}
