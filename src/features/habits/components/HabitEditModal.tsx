import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { SegmentedControl } from '@/components/SegmentedControl';
import { Dialog } from '@/components/Dialog';
import { Text } from '@/components/Text';
import { Caption, SectionTitle } from '@/components/Typography';
import type { Habit, HabitChanges } from '@/features/habits/hooks/useHabits';
import { palette } from '@/theme/palette';

interface HabitEditModalProps {
  habit: Habit;
  /** Categories already in use, offered as quick picks. */
  categories: string[];
  onSave: (changes: HabitChanges) => void;
  onArchive: () => void;
  onClose: () => void;
}

const KINDS = [
  { value: 'yes_no', label: 'Ja/nee' },
  { value: 'numeric', label: 'Getal' },
] as const;

const INPUT = 'h-11 rounded border border-line bg-surface px-3 font-sans text-base text-ink';

/** A dialog to change a habit's name, type, unit and category, or to archive it. */
export function HabitEditModal({
  habit,
  categories,
  onSave,
  onArchive,
  onClose,
}: HabitEditModalProps) {
  const [name, setName] = useState(habit.name);
  const [kind, setKind] = useState(habit.kind);
  const [unit, setUnit] = useState(habit.unit ?? '');
  const [category, setCategory] = useState(habit.category ?? '');
  const [adding, setAdding] = useState(false);
  const canSave = name.trim().length > 0;
  const current = category.trim();
  // While typing a new category it is not a chip yet; afterwards it is.
  const options =
    !adding && current && !categories.includes(current) ? [...categories, current] : categories;

  function save() {
    if (!canSave) return;
    onSave({
      name: name.trim(),
      kind,
      unit: kind === 'numeric' ? unit.trim() || null : null,
      category: category.trim() || null,
    });
  }

  return (
    <Dialog onClose={onClose}>
      <SectionTitle>Gewoonte bewerken</SectionTitle>

      <View className="gap-1.5">
        <Caption>Naam</Caption>
        <TextInput
          className={INPUT}
          value={name}
          onChangeText={setName}
          placeholderTextColor={palette.ink.subtle}
        />
      </View>

      <View className="gap-1.5">
        <Caption>Type</Caption>
        <SegmentedControl options={KINDS} value={kind} onChange={setKind} />
      </View>

      {kind === 'numeric' ? (
        <View className="gap-1.5">
          <Caption>Eenheid</Caption>
          <TextInput
            className={INPUT}
            value={unit}
            onChangeText={setUnit}
            placeholder="Bijvoorbeeld kg of km"
            placeholderTextColor={palette.ink.subtle}
          />
        </View>
      ) : null}

      <View className="gap-1.5">
        <Caption>Categorie</Caption>
        <View className="flex-row flex-wrap gap-1.5">
          {options.map((name) => {
            const active = name === category.trim();
            return (
              <Pressable
                key={name}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => setCategory(active ? '' : name)}
                className={`h-8 justify-center rounded border px-3 ${
                  active ? 'border-accent-softLine bg-accent-soft' : 'border-line'
                }`}
              >
                <Text className={`text-sm ${active ? 'text-accent-softFg' : 'text-ink-muted'}`}>
                  {name}
                </Text>
              </Pressable>
            );
          })}
          {adding ? null : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Nieuwe categorie"
              onPress={() => setAdding(true)}
              className="h-8 justify-center rounded border border-dashed border-line px-3"
            >
              <Text className="text-sm text-ink-muted">+</Text>
            </Pressable>
          )}
        </View>
        {adding ? (
          <TextInput
            autoFocus
            className={INPUT}
            value={category}
            onChangeText={setCategory}
            placeholder="Nieuwe categorie"
            placeholderTextColor={palette.ink.subtle}
          />
        ) : null}
      </View>

      <View className="flex-row items-center justify-between">
        <Pressable
          accessibilityRole="button"
          onPress={onArchive}
          className="h-11 justify-center rounded"
        >
          <Text className="text-danger-softFg">Archiveren</Text>
        </Pressable>
        <View className="flex-row gap-2">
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
            onPress={save}
            className={`h-11 justify-center rounded bg-accent px-4 ${canSave ? '' : 'opacity-40'}`}
          >
            <Text className="font-semibold text-accent-fg">Opslaan</Text>
          </Pressable>
        </View>
      </View>
    </Dialog>
  );
}
