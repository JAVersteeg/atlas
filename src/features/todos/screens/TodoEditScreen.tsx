import { type NavigationAction, usePreventRemove } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Trash2 } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { Caption } from '@/components/Typography';
import { DatePickerDialog } from '@/features/todos/components/DatePickerDialog';
import { NotesField } from '@/features/todos/components/NotesField';
import { ListPickerDialog } from '@/features/todos/components/ListPickerDialog';
import { ReminderDialog } from '@/features/todos/components/ReminderDialog';
import { SettingRow } from '@/features/todos/components/SettingRow';
import { UnsavedDialog } from '@/features/todos/components/UnsavedDialog';
import { dueLabel } from '@/features/todos/dueLabel';
import { useTodoEditor } from '@/features/todos/hooks/useTodoEditor';
import { useTodoLists, type TodoList } from '@/features/todos/hooks/useTodoLists';
import {
  buildPayload,
  emptyForm,
  formFromTodo,
  reminderSummary,
  TODO_CONTEXT_LABELS,
  type TodoContext,
  type TodoFormValues,
} from '@/features/todos/todoForm';
import { useToday } from '@/hooks/useToday';
import type { RootStackParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

type TodoEditScreenProps = NativeStackScreenProps<RootStackParamList, 'TodoEdit'>;

interface ContextRowProps {
  value: TodoContext;
  onChange: (value: TodoContext) => void;
}

/** Work or private, two buttons on one hairline row. */
function ContextRow({ value, onChange }: ContextRowProps) {
  return (
    <View className="min-h-12 flex-row items-center gap-2.5 border-t border-line py-2.5">
      <Text className="w-28 font-engraved text-sm font-normal text-ink-muted">Soort</Text>
      <View className="flex-1 flex-row gap-2">
        {(['private', 'work'] as const).map((option) => (
          <Pressable
            key={option}
            accessibilityRole="button"
            accessibilityState={{ selected: value === option }}
            onPress={() => onChange(option)}
            className={`border px-3 py-1.5 ${
              value === option ? 'border-accent bg-surface-muted' : 'border-line'
            }`}
          >
            <Text
              className={`font-geo text-base font-normal ${
                value === option ? 'text-ink' : 'text-ink-subtle'
              }`}
            >
              {TODO_CONTEXT_LABELS[option]}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

interface TodoFormProps {
  navigation: TodoEditScreenProps['navigation'];
  initial: TodoFormValues;
  lists: TodoList[];
  today: string;
  isNew: boolean;
  onBack: () => void;
  /** An error from loading or saving, shown above the save button. */
  loadError: string | null;
  /** Resolves to an error, or null once saved; the form then goes back. */
  onSave: (values: TodoFormValues) => Promise<string | null>;
  /** Resolves to true once the todo is gone. */
  onDelete: () => Promise<boolean>;
}

function TodoForm({
  navigation,
  initial,
  lists,
  today,
  isNew,
  onBack,
  loadError,
  onSave,
  onDelete,
}: TodoFormProps) {
  const [initialValues] = useState(initial);
  const [values, setValues] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  // Saved or deleted: the screen may close without asking.
  const [done, setDone] = useState(false);
  const [picker, setPicker] = useState<'list' | 'date' | 'reminder' | null>(null);
  const set = (changes: Partial<TodoFormValues>) =>
    setValues((previous) => ({ ...previous, ...changes }));
  const dirty = JSON.stringify(values) !== JSON.stringify(initialValues);

  async function save() {
    const saveError = await onSave(values);
    setError(saveError);
    if (saveError === null) setDone(true);
  }

  // Leave only after the render that lifts the unsaved-changes guard.
  useEffect(() => {
    if (done) onBack();
  }, [done, onBack]);

  // The blocked back action, replayed when the changes are discarded.
  const [leaving, setLeaving] = useState<NavigationAction | null>(null);
  usePreventRemove(dirty && !done, ({ data }) => setLeaving(data.action));
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  async function remove() {
    setConfirmingDelete(false);
    if (await onDelete()) setDone(true);
    else setError('Verwijderen mislukt. Probeer het opnieuw.');
  }

  return (
    <Screen
      title={isNew ? 'Nieuwe todo' : 'Todo'}
      onBack={onBack}
      actions={
        isNew ? undefined : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Verwijderen"
            onPress={() => setConfirmingDelete(true)}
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
      <View>
        <TextInput
          accessibilityLabel="Titel"
          className="pb-3 pt-1 font-engraved text-2xl text-ink"
          placeholder="Titel"
          placeholderTextColor={palette.ink.subtle}
          value={values.title}
          onChangeText={(title) => set({ title })}
          autoFocus={isNew}
          multiline
        />
        {lists.length > 1 ? (
          <SettingRow
            label="Lijst"
            value={lists.find((list) => list.id === values.listId)?.name ?? 'Kies een lijst'}
            onPress={() => setPicker('list')}
          />
        ) : null}
        <ContextRow value={values.context} onChange={(context) => set({ context })} />
        <SettingRow
          label="Datum"
          value={values.dueDate ? dueLabel(values.dueDate, today) : 'Geen'}
          empty={!values.dueDate}
          onPress={() => setPicker('date')}
        />
        <SettingRow
          label="Herinnering"
          value={reminderSummary(values, today)}
          empty={
            values.reminderMode === 'off' || (values.reminderMode === 'auto' && !values.dueDate)
          }
          onPress={() => setPicker('reminder')}
        />
        <NotesField value={values.notes} onChange={(notes) => set({ notes })} />
      </View>
      {picker === 'list' ? (
        <ListPickerDialog
          lists={lists}
          value={values.listId}
          onSelect={(listId) => {
            set({ listId });
            setPicker(null);
          }}
          onClose={() => setPicker(null)}
        />
      ) : null}
      {picker === 'date' ? (
        <DatePickerDialog
          quick
          value={values.dueDate}
          today={today}
          onSelect={(dueDate) => {
            set({ dueDate });
            setPicker(null);
          }}
          onClear={() => {
            set({ dueDate: null });
            setPicker(null);
          }}
          onClose={() => setPicker(null)}
        />
      ) : null}
      {confirmingDelete ? (
        <ConfirmDialog
          title="Todo verwijderen?"
          body={initialValues.title}
          confirmLabel="Verwijderen"
          onConfirm={() => void remove()}
          onClose={() => setConfirmingDelete(false)}
        />
      ) : null}
      {leaving ? (
        <UnsavedDialog
          isNew={isNew}
          onSave={() => {
            setLeaving(null);
            void save();
          }}
          onDiscard={() => {
            setLeaving(null);
            navigation.dispatch(leaving);
          }}
          onClose={() => setLeaving(null)}
        />
      ) : null}
      {picker === 'reminder' ? (
        <ReminderDialog
          values={values}
          today={today}
          onChange={set}
          onClose={() => setPicker(null)}
        />
      ) : null}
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
    if (await editor.save(result.payload)) return null;
    return 'Opslaan mislukt. Probeer het opnieuw.';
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
      navigation={navigation}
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
      onDelete={editor.remove}
    />
  );
}
