import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Star, Trash2 } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { ActivityIndicator, TextInput, View } from 'react-native';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { HeaderButton } from '@/components/HeaderButton';
import { Screen } from '@/components/Screen';
import { Caption } from '@/components/Typography';
import { NotesField } from '@/features/notes/components/NotesField';
import { useNoteEditor } from '@/features/notes/hooks/useNoteEditor';
import {
  buildNotePayload,
  EMPTY_NOTE,
  formFromNote,
  isNoteChanged,
  type NoteFormValues,
  type NotePayload,
} from '@/features/notes/noteForm';
import { ContextField } from '@/features/todos/components/ContextField';
import { useSaveOnLeave } from '@/hooks/useSaveOnLeave';
import type { RootStackParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

type NoteEditScreenProps = NativeStackScreenProps<RootStackParamList, 'NoteEdit'>;

const SAVE_ERROR = 'Opslaan mislukt. Probeer het opnieuw.';

interface NoteFormProps {
  initial: NoteFormValues;
  isNew: boolean;
  onBack: () => void;
  /** These resolve to true once stored, or gone. */
  onSave: (payload: NotePayload) => Promise<boolean>;
  onSaveBody: (body: string) => Promise<boolean>;
  onDelete: () => Promise<boolean>;
}

function NoteForm({ initial, isNew, onBack, onSave, onSaveBody, onDelete }: NoteFormProps) {
  // What is stored: Back saves when the form differs.
  const [stored, setStored] = useState(initial);
  const [values, setValues] = useState(initial);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const set = (changes: Partial<NoteFormValues>) =>
    setValues((previous) => ({ ...previous, ...changes }));

  // One after the other, so the last tap is what stays stored.
  const bodySaves = useRef<Promise<void>>(Promise.resolve());

  async function save(): Promise<string | null> {
    await bodySaves.current;
    const result = buildNotePayload(values);
    if (!result.ok) return result.error;
    return (await onSave(result.payload)) ? null : SAVE_ERROR;
  }
  const { error, setError, close } = useSaveOnLeave(isNoteChanged(values, stored, isNew), save);

  function toggleTask(body: string) {
    set({ body });
    if (isNew) return;
    bodySaves.current = bodySaves.current.then(async () => {
      const ok = await onSaveBody(body);
      if (ok) setStored((previous) => ({ ...previous, body }));
      setError(ok ? null : SAVE_ERROR);
    });
  }

  async function remove() {
    setConfirmingDelete(false);
    if (await onDelete()) close();
    else setError('Verwijderen mislukt. Probeer het opnieuw.');
  }

  return (
    <Screen
      title={isNew ? 'Nieuwe notitie' : 'Notitie'}
      onBack={onBack}
      actions={
        <>
          <HeaderButton
            icon={Star}
            label={values.isFavorite ? 'Uit favorieten halen' : 'Favoriet maken'}
            color={values.isFavorite ? palette.accent.DEFAULT : palette.ink.subtle}
            fill={values.isFavorite ? palette.accent.DEFAULT : undefined}
            onPress={() => set({ isFavorite: !values.isFavorite })}
          />
          {isNew ? null : (
            <HeaderButton
              icon={Trash2}
              label="Verwijderen"
              color={palette.danger.DEFAULT}
              onPress={() => setConfirmingDelete(true)}
            />
          )}
        </>
      }
      // Only room for what stops you leaving: a missing title or a failed save.
      footer={error ? <Caption className="text-danger-softFg">{error}</Caption> : undefined}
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
        <ContextField
          value={values.context}
          // Optional here: pressing the chosen one clears it.
          onPress={(context) => set({ context: values.context === context ? null : context })}
        />
        <NotesField
          value={values.body}
          onChange={(body) => set({ body })}
          onToggleTask={toggleTask}
          placeholder="Schrijf iets…"
        />
      </View>
      {confirmingDelete ? (
        <ConfirmDialog
          title="Notitie verwijderen?"
          body={stored.title}
          confirmLabel="Verwijderen"
          onConfirm={() => void remove()}
          onClose={() => setConfirmingDelete(false)}
        />
      ) : null}
    </Screen>
  );
}

/** Adds a note, or reads and edits one; Back saves. */
export function NoteEditScreen({ navigation, route }: NoteEditScreenProps) {
  const { noteId, context = null } = route.params;
  const editor = useNoteEditor(noteId);
  const isNew = noteId === undefined;

  if (!isNew && editor.note === null) {
    return (
      <Screen title="Notitie" onBack={navigation.goBack}>
        {editor.isLoading ? (
          <ActivityIndicator color={palette.accent.DEFAULT} className="py-10" />
        ) : (
          <Caption className="text-danger-softFg">{editor.error}</Caption>
        )}
      </Screen>
    );
  }

  return (
    <NoteForm
      initial={editor.note ? formFromNote(editor.note) : { ...EMPTY_NOTE, context }}
      isNew={isNew}
      onBack={navigation.goBack}
      onSave={editor.save}
      onSaveBody={editor.saveBody}
      onDelete={editor.remove}
    />
  );
}
