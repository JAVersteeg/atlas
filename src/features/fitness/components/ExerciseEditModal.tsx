import { useState } from 'react';
import { Modal, Pressable, ScrollView, Switch, TextInput, View } from 'react-native';

import { SegmentedControl } from '@/components/SegmentedControl';
import { Text } from '@/components/Text';
import { SectionTitle, SmallHeader } from '@/components/Typography';
import { CATEGORIES, CATEGORY_LABELS } from '@/features/fitness/categories';
import { Chip } from '@/features/fitness/components/Chip';
import { formatStepperKg, type Exercise } from '@/features/fitness/sets';
import { palette } from '@/theme/palette';
import type { ExerciseKind } from '@/types/database';

export type ExerciseFields = Pick<
  Exercise,
  'name' | 'category' | 'kind' | 'bodyweight' | 'weight_step'
>;

const KINDS: readonly { value: ExerciseKind; label: string }[] = [
  { value: 'weight_reps', label: 'Herhalingen' },
  { value: 'time', label: 'Tijd' },
];
const STEPS = [0.5, 1, 1.25, 2, 2.5, 5];

interface ExerciseEditModalProps {
  title: string;
  initial: ExerciseFields;
  isSaving: boolean;
  onSave: (fields: ExerciseFields) => void;
  onClose: () => void;
}

/** Name, category, type, bodyweight and weight step of a new or existing exercise. */
export function ExerciseEditModal({
  title,
  initial,
  isSaving,
  onSave,
  onClose,
}: ExerciseEditModalProps) {
  const [fields, setFields] = useState(initial);
  const update = (patch: Partial<ExerciseFields>) =>
    setFields((previous) => ({ ...previous, ...patch }));
  const canSave = fields.name.trim().length > 0 && !isSaving;

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <Pressable className="flex-1 items-center justify-center bg-black/60 px-4" onPress={onClose}>
        <Pressable className="max-h-[90%] w-full max-w-md rounded-lg border border-line bg-surface-muted">
          <ScrollView contentContainerClassName="gap-5 p-5" keyboardShouldPersistTaps="handled">
            <SectionTitle>{title}</SectionTitle>

            <View className="gap-2">
              <SmallHeader>Naam</SmallHeader>
              <TextInput
                value={fields.name}
                onChangeText={(name) => update({ name })}
                className="h-11 rounded border border-line bg-surface px-3 font-sans text-base text-ink"
                placeholder="Bijv. Bench Press"
                placeholderTextColor={palette.ink.subtle}
              />
            </View>

            <View className="gap-2">
              <SmallHeader>Categorie</SmallHeader>
              <View className="flex-row flex-wrap gap-2">
                {CATEGORIES.map((category) => (
                  <Chip
                    key={category}
                    label={CATEGORY_LABELS[category]}
                    selected={fields.category === category}
                    onPress={() => update({ category })}
                  />
                ))}
              </View>
            </View>

            <View className="gap-2">
              <SmallHeader>Meten in</SmallHeader>
              <SegmentedControl
                options={KINDS}
                value={fields.kind}
                onChange={(kind) => update({ kind })}
              />
            </View>

            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-4">
                <SmallHeader>Lichaamsgewicht</SmallHeader>
                <Text className="text-sm text-ink-muted">Gewicht telt als extra gewicht.</Text>
              </View>
              <Switch
                value={fields.bodyweight}
                onValueChange={(bodyweight) => update({ bodyweight })}
                trackColor={{ false: palette.line.strong, true: palette.accent.strong }}
                thumbColor={fields.bodyweight ? palette.accent.light : palette.ink.muted}
              />
            </View>

            <View className="gap-2">
              <SmallHeader>Stap gewicht (kg)</SmallHeader>
              <View className="flex-row flex-wrap gap-2">
                {STEPS.map((step) => (
                  <Chip
                    key={step}
                    label={formatStepperKg(step)}
                    selected={fields.weight_step === step}
                    onPress={() => update({ weight_step: step })}
                  />
                ))}
              </View>
            </View>

            <View className="flex-row justify-end gap-2">
              <Pressable
                accessibilityRole="button"
                onPress={onClose}
                className="h-11 justify-center rounded px-4"
              >
                <Text className="text-ink-muted">Annuleren</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={!canSave}
                onPress={() => onSave({ ...fields, name: fields.name.trim() })}
                className={`h-11 justify-center rounded bg-accent px-4 ${canSave ? '' : 'opacity-40'}`}
              >
                <Text className="font-semibold text-accent-fg">Opslaan</Text>
              </Pressable>
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
