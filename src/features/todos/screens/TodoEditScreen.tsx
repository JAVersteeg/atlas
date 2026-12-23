import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Trash2 } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { ActivityIndicator, TextInput, View } from 'react-native';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { HeaderButton } from '@/components/HeaderButton';
import { Screen } from '@/components/Screen';
import { Caption } from '@/components/Typography';
import { ContextField } from '@/features/todos/components/ContextField';
import { DatePickerDialog } from '@/features/todos/components/DatePickerDialog';
import { NotesField } from '@/features/notes/components/NotesField';
import { ListPickerDialog } from '@/features/todos/components/ListPickerDialog';
import { ReminderDialog } from '@/features/todos/components/ReminderDialog';
import { SettingRow } from '@/components/SettingRow';
import { dueLabel } from '@/features/todos/dueLabel';
import { useTodoEditor } from '@/features/todos/hooks/useTodoEditor';
import { useTodoLists, type TodoList } from '@/features/todos/hooks/useTodoLists';
import {
  emptyForm,
  formFromTodo,
  leaveOutcome,
  reminderSummary,
  type TodoFormValues,
  type TodoPayload,
} from '@/features/todos/todoForm';
import { useSaveOnLeave } from '@/hooks/useSaveOnLeave';
import { useToday } from '@/hooks/useToday';
import type { RootStackParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

const SAVE_ERROR = 'Opslaan mislukt. Probeer het opnieuw.';

type TodoEditScreenProps = NativeStackScreenProps<RootStackParamList, 'TodoEdit'>;

interface TodoFormProps {
  initial: TodoFormValues;
  lists: TodoList[];
  today: string;
  isNew: boolean;
  onBack: () => void;
  /** An error from loading or saving, shown above the save button. */
  loadError: string | null;
  /** Resolves to an error, or null once saved. */
  onSave: (payload: TodoPayload) => Promise<string | null>;
  /** Stores only the notes, right after a checkbox was tapped; resolves to true once stored. */
  onSaveNotes: (notes: string) => Promise<boolean>;
  /** Resolves to true once the todo is gone. */
  onDelete: () => Promise<boolean>;
}

function TodoForm({
  initial,
  lists,
  today,
  isNew,
  onBack,
  loadError,
  onSave,
  onSaveNotes,
  onDelete,
}: TodoFormProps) {
  // What is stored: the form is dirty when it differs.
  const [initialValues, setInitialValues] = useState(initial);
  const [values, setValues] = useState(initial);
  const [picker, setPicker] = useState<'list' | 'date' | 'reminder' | null>(null);
  const set = (changes: Partial<TodoFormValues>) =>
    setValues((previous) => ({ ...previous, ...changes }));
  const dirty = JSON.stringify(values) !== JSON.stringify(initialValues);

  // One after the other, so the last tap is what stays stored.
  const noteSaves = useRef<Promise<void>>(Promise.resolve());

  async function save(): Promise<string | null> {
    await noteSaves.current;
    const outcome = leaveOutcome(values, initialValues);
    if (outcome.action === 'leave') return null;
    return outcome.action === 'stay' ? outcome.error : onSave(outcome.payload);
  }
  const { error, setError, close } = useSaveOnLeave(dirty, save);

  function toggleTask(notes: string) {
    set({ notes });
    if (isNew) return;
    noteSaves.current = noteSaves.current.then(async () => {
      const ok = await onSaveNotes(notes);
      if (ok) setInitialValues((previous) => ({ ...previous, notes }));
      setError(ok ? null : SAVE_ERROR);
    });
  }
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  async function remove() {
    setConfirmingDelete(false);
    if (await onDelete()) close();
    else setError('Verwijderen mislukt. Probeer het opnieuw.');
  }

  return (
    <Screen
      title={isNew ? 'Nieuwe todo' : 'Todo'}
      onBack={onBack}
      actions={
        isNew ? undefined : (
          <HeaderButton
            icon={Trash2}
            label="Verwijderen"
            color={palette.danger.DEFAULT}
            onPress={() => setConfirmingDelete(true)}
          />
        )
      }
      // Only room for what stops you leaving: a missing title or a failed save.
      footer={
        (error ?? loadError) ? (
          <Caption className="text-danger-softFg">{error ?? loadError}</Caption>
        ) : undefined
      }
      fill
    >
      <View className="grow">
        <TextInput
          accessibilityLabel="Titel"
          className="px-0 pb-3 pt-1 font-display text-[20px] leading-[26px] text-ink"
          placeholder="Titel"
          placeholderTextColor={palette.ink.subtle}
          value={values.title}
          onChangeText={(title) => set({ title })}
          autoFocus={isNew}
          multiline
        />
        <ContextField value={values.context} onPress={(context) => set({ context })} />
        {lists.length > 1 ? (
          <SettingRow
            label="Lijst"
            value={lists.find((list) => list.id === values.listId)?.name ?? 'Kies een lijst'}
            onPress={() => setPicker('list')}
          />
        ) : null}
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
        <NotesField
          value={values.notes}
          onChange={(notes) => set({ notes })}
          onToggleTask={toggleTask}
        />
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

  async function save(payload: TodoPayload): Promise<string | null> {
    if (await editor.save(payload)) return null;
    return SAVE_ERROR;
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
      onSaveNotes={editor.saveNotes}
      onDelete={editor.remove}
    />
  );
}
