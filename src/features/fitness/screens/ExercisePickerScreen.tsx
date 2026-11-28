import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Plus, Search, SearchX, SlidersHorizontal, X } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  SectionList,
  TextInput,
  View,
} from 'react-native';

import { EmptyState } from '@/components/EmptyState';
import { ScreenHeader } from '@/components/ScreenHeader';
import { Text } from '@/components/Text';
import { SectionBand } from '@/components/SectionBand';
import { Caption } from '@/components/Typography';
import { CATEGORIES, CATEGORY_LABELS } from '@/features/fitness/categories';
import { Chip } from '@/features/fitness/components/Chip';
import {
  ExerciseEditModal,
  type ExerciseFields,
} from '@/features/fitness/components/ExerciseEditModal';
import { ExercisePickerRow } from '@/features/fitness/components/ExercisePickerRow';
import { useExercises } from '@/features/fitness/hooks/useExercises';
import { isNewName, pickerSections } from '@/features/fitness/picker';
import type { Exercise } from '@/features/fitness/sets';
import type { RootStackParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';
import type { ExerciseCategory } from '@/types/database';

type ExercisePickerScreenProps = NativeStackScreenProps<RootStackParamList, 'ExercisePicker'>;

/** Search or filter the exercises (recent first), or create a new one, then open it. */
export function ExercisePickerScreen({ navigation, route }: ExercisePickerScreenProps) {
  const { day } = route.params;
  const { exercises, lastDays, doneOnDay, isLoading, error, createExercise } = useExercises(day);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ExerciseCategory | null>(null);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [creating, setCreating] = useState<ExerciseFields | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const sections = useMemo(
    () => pickerSections(exercises, lastDays, query, category),
    [exercises, lastDays, query, category],
  );
  const typedName = query.trim();
  const canCreate = isNewName(exercises, query);

  const open = useCallback(
    (exercise: Exercise) =>
      navigation.replace('Exercise', { exerciseId: exercise.id, name: exercise.name, day }),
    [navigation, day],
  );

  const startCreating = () =>
    setCreating({
      name: canCreate ? typedName : '',
      category: category ?? 'chest',
      kind: 'weight_reps',
      bodyweight: false,
      weight_step: 1,
    });

  const create = async (fields: ExerciseFields) => {
    setIsSaving(true);
    const exercise = await createExercise(fields);
    setIsSaving(false);
    if (exercise) {
      setCreating(null);
      open(exercise);
    }
  };

  return (
    <View className="flex-1 bg-surface">
      <ScreenHeader
        title="Oefening kiezen"
        onBack={navigation.goBack}
        actions={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Nieuwe oefening"
            onPress={startCreating}
            className="h-12 w-12 items-center justify-center"
          >
            <Plus size={26} color={palette.white} strokeWidth={2} />
          </Pressable>
        }
      />

      <View className="gap-3 pb-2 pt-2">
        <View
          className={`mx-4 h-12 flex-row items-center rounded border bg-surface-muted pl-3 ${isSearchFocused ? 'border-accent' : 'border-line'}`}
        >
          <Search
            size={20}
            color={isSearchFocused ? palette.accent.DEFAULT : palette.ink.subtle}
            strokeWidth={2}
          />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            placeholder="Zoek een oefening"
            placeholderTextColor={palette.ink.subtle}
            cursorColor={palette.accent.DEFAULT}
            selectionColor={palette.accent.softLine}
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="search"
            className="h-full flex-1 px-2 font-sans text-base text-ink"
          />
          {query ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Zoekopdracht wissen"
              onPress={() => setQuery('')}
              className="h-12 w-12 items-center justify-center"
            >
              <X size={20} color={palette.ink.muted} strokeWidth={2} />
            </Pressable>
          ) : null}
          <View className="h-6 w-px bg-line" />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              category ? `Filter: ${CATEGORY_LABELS[category]}` : 'Filter op categorie'
            }
            accessibilityState={{ expanded: showFilters }}
            onPress={() => setShowFilters((open) => !open)}
            className="h-12 w-12 items-center justify-center"
          >
            <View
              className={`h-9 w-9 items-center justify-center rounded ${showFilters ? 'bg-accent-soft' : ''}`}
            >
              <SlidersHorizontal
                size={20}
                color={showFilters || category ? palette.accent.DEFAULT : palette.ink.muted}
                strokeWidth={2}
              />
              {/* An active filter stays visible while the chips are hidden. */}
              {category && !showFilters ? (
                <View className="absolute right-1 top-1 h-2 w-2 rounded-full bg-accent" />
              ) : null}
            </View>
          </Pressable>
        </View>

        {showFilters ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerClassName="gap-2 px-4"
          >
            <Chip label="Alle" selected={category === null} onPress={() => setCategory(null)} />
            {CATEGORIES.map((key) => (
              <Chip
                key={key}
                label={CATEGORY_LABELS[key]}
                selected={category === key}
                onPress={() => setCategory(category === key ? null : key)}
              />
            ))}
          </ScrollView>
        ) : null}
        {error ? <Caption className="px-4 text-danger-softFg">{error}</Caption> : null}
      </View>

      {isLoading ? (
        <ActivityIndicator color={palette.accent.DEFAULT} className="py-10" />
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(exercise, index) => `${exercise.id}-${index}`}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          stickySectionHeadersEnabled
          contentContainerClassName="pb-10"
          renderSectionHeader={({ section }) => <SectionBand title={section.title} />}
          renderItem={({ item: exercise }) => (
            <ExercisePickerRow
              exercise={exercise}
              isDone={doneOnDay.has(exercise.id)}
              query={query}
              onPress={open}
            />
          )}
          ListHeaderComponent={
            canCreate ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Nieuwe oefening ${typedName}`}
                onPress={startCreating}
                className="min-h-16 flex-row items-center gap-3 border-b border-line px-4 py-3 active:bg-surface-muted"
              >
                <View className="h-10 w-10 items-center justify-center rounded border border-accent-softLine bg-accent-soft">
                  <Plus size={20} color={palette.accent.softFg} strokeWidth={2.25} />
                </View>
                <View className="flex-1 gap-0.5">
                  <Text numberOfLines={1} className="text-base font-semibold text-accent">
                    {typedName}
                  </Text>
                  <Caption>Nieuwe oefening toevoegen</Caption>
                </View>
              </Pressable>
            ) : undefined
          }
          ListEmptyComponent={
            canCreate ? undefined : (
              <EmptyState
                icon={SearchX}
                title="Niets gevonden"
                body={
                  category
                    ? `Geen oefeningen in ${CATEGORY_LABELS[category]}${typedName ? ` met "${typedName}"` : ''}.`
                    : 'Geen oefeningen gevonden.'
                }
              />
            )
          }
        />
      )}

      {creating ? (
        <ExerciseEditModal
          title="Nieuwe oefening"
          initial={creating}
          isSaving={isSaving}
          onSave={(fields) => void create(fields)}
          onClose={() => setCreating(null)}
        />
      ) : null}
    </View>
  );
}
