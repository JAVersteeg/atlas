import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, TextInput, View } from 'react-native';

import { Chip } from '@/components/Chip';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { Caption, SmallHeader } from '@/components/Typography';
import { DayField } from '@/features/todos/components/DayField';
import { TimeField } from '@/features/todos/components/TimeField';
import { useTodoEditor } from '@/features/todos/hooks/useTodoEditor';
import { useTodoLists, type TodoList } from '@/features/todos/hooks/useTodoLists';
import {
  buildPayload,
  DEFAULT_REMINDER_TIME,
  emptyForm,
  formFromTodo,
  type ReminderMode,
  type TodoFormValues,
} from '@/features/todos/todoForm';
import { useToday } from '@/hooks/useToday';
import type { RootStackParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

type TodoEditScreenProps = NativeStackScreenProps<RootStackParamList, 'TodoEdit'>;

const INPUT_CLASS = 'rounded border border-line bg-surface-muted px-3 font-sans text-base text-ink';

interface TodoFormProps {
  initial: TodoFormValues;
  lists: TodoList[];
  today: string;
  isNew: boolean;
  onBack: () => void;
  /** An error from loading or saving, shown above the save button. */
  loadError: string | null;
  onSave: (values: TodoFormValues) => Promise<string | null>;
  onDelete: () => void;
}

function TodoForm({
  initial,
  lists,
  today,
  isNew,
  onBack,
  loadError,
  onSave,
  onDelete,
}: TodoFormProps) {
  const [values, setValues] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const set = (changes: Partial<TodoFormValues>) =>
    setValues((previous) => ({ ...previous, ...changes }));

  async function save() {
    setError(await onSave(values));
  }

  const reminderChoices: { mode: ReminderMode; label: string }[] = [
    { mode: 'auto', label: `Op de dag zelf (${DEFAULT_REMINDER_TIME})` },
    { mode: 'off', label: 'Geen' },
    { mode: 'custom', label: 'Eigen tijdstip' },
  ];

  return (
    <Screen
      title={isNew ? 'Nieuwe todo' : 'Todo'}
      onBack={onBack}
      actions={
        isNew ? undefined : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Verwijderen"
            onPress={onDelete}
            className="h-11 w-11 items-center justify-center"
          >
            <Trash2 size={24} color={palette.danger.DEFAULT} strokeWidth={2} />
          </Pressable>
        )
      }
      footer={
        <>
          {(error ?? loadError) ? (
            <Caption className="text-danger-softFg">{error ?? loadError}</Caption>
          ) : null}
          <Pressable
            accessibilityRole="button"
            onPress={save}
            className="h-12 items-center justify-center rounded bg-accent"
          >
            <Text className="font-semibold text-accent-fg">Opslaan</Text>
          </Pressable>
        </>
      }
    >
      <View className="gap-5">
        <TextInput
          accessibilityLabel="Titel"
          className={`h-12 ${INPUT_CLASS}`}
          placeholder="Titel"
          placeholderTextColor={palette.ink.subtle}
          value={values.title}
          onChangeText={(title) => set({ title })}
          autoFocus={isNew}
        />
        <TextInput
          accessibilityLabel="Notities"
          className={`min-h-24 py-2 ${INPUT_CLASS}`}
          placeholder="Notities"
          placeholderTextColor={palette.ink.subtle}
          value={values.notes}
          onChangeText={(notes) => set({ notes })}
          multiline
          textAlignVertical="top"
        />
        {lists.length > 1 ? (
          <View className="gap-2">
            <SmallHeader className="text-ink-muted">Lijst</SmallHeader>
            <View className="flex-row flex-wrap gap-2">
              {lists.map((list) => (
                <Chip
                  key={list.id}
                  label={list.name}
                  selected={values.listId === list.id}
                  onPress={() => set({ listId: list.id })}
                />
              ))}
            </View>
          </View>
        ) : null}
        <DayField
          label="Einddatum"
          value={values.dueDate}
          today={today}
          allowClear
          onChange={(dueDate) => set({ dueDate })}
        />
        <View className="gap-2">
          <SmallHeader className="text-ink-muted">Herinnering</SmallHeader>
          <View className="flex-row flex-wrap gap-2">
            {reminderChoices.map(({ mode, label }) => (
              <Chip
                key={mode}
                label={label}
                selected={values.reminderMode === mode}
                onPress={() =>
                  set({
                    reminderMode: mode,
                    ...(mode === 'custom' && !values.reminderDate ? { reminderDate: today } : {}),
                  })
                }
              />
            ))}
          </View>
          {values.reminderMode === 'auto' && !values.dueDate ? (
            <Caption>Kies een einddatum om op die dag een herinnering te krijgen.</Caption>
          ) : null}
        </View>
        {values.reminderMode === 'custom' ? (
          <View className="gap-5">
            <DayField
              label="Herinnering op"
              value={values.reminderDate}
              today={today}
              onChange={(reminderDate) => set({ reminderDate })}
            />
            <TimeField
              label="Om"
              value={values.reminderTime}
              onChange={(reminderTime) => set({ reminderTime })}
            />
          </View>
        ) : null}
      </View>
    </Screen>
  );
}

/** Adds a todo, or edits one: title, notes, list, due day and reminder. */
export function TodoEditScreen({ navigation, route }: TodoEditScreenProps) {
  const { todoId, listId, dueDate } = route.params;
  const today = useToday();
  const { lists, isLoading: listsLoading, error: listsError } = useTodoLists();
  const editor = useTodoEditor(todoId);
  const isNew = todoId === undefined;
  const isLoading = listsLoading || editor.isLoading;
  const ready = !isLoading && (isNew || editor.todo !== null);

  async function save(values: TodoFormValues): Promise<string | null> {
    const result = buildPayload(values);
    if (!result.ok) return result.error;
    if (await editor.save(result.payload)) {
      navigation.goBack();
      return null;
    }
    return 'Opslaan mislukt. Probeer het opnieuw.';
  }

  function confirmDelete() {
    Alert.alert('Todo verwijderen?', editor.todo?.title, [
      { text: 'Annuleren', style: 'cancel' },
      {
        text: 'Verwijderen',
        style: 'destructive',
        onPress: () => {
          void editor.remove().then((removed) => {
            if (removed) navigation.goBack();
          });
        },
      },
    ]);
  }

  if (!ready) {
    return (
      <Screen title={isNew ? 'Nieuwe todo' : 'Todo'} onBack={navigation.goBack}>
        {isLoading ? (
          <ActivityIndicator color={palette.accent.DEFAULT} className="py-10" />
        ) : (
          <Caption className="text-danger-softFg">{editor.error ?? listsError}</Caption>
        )}
      </Screen>
    );
  }

  return (
    <TodoForm
      initial={
        editor.todo
          ? formFromTodo(editor.todo)
          : emptyForm(listId ?? lists[0]?.id ?? null, dueDate ?? null)
      }
      lists={lists}
      today={today}
      isNew={isNew}
      onBack={navigation.goBack}
      loadError={listsError}
      onSave={save}
      onDelete={confirmDelete}
    />
  );
}
