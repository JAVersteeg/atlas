import { useNavigation } from '@react-navigation/native';
import { useRef, useState } from 'react';
import { ActivityIndicator } from 'react-native';

import { Screen } from '@/components/Screen';
import { Caption } from '@/components/Typography';
import { useBacklog } from '@/features/backlog/hooks/useBacklog';
import { NotesField } from '@/features/notes/components/NotesField';
import { useSaveOnLeave } from '@/hooks/useSaveOnLeave';
import { palette } from '@/theme/palette';

const SAVE_ERROR = 'Opslaan mislukt. Probeer het opnieuw.';

interface BacklogPageProps {
  initial: string;
  onBack: () => void;
  /** Resolves to true once stored. */
  onSave: (body: string) => Promise<boolean>;
}

function BacklogPage({ initial, onBack, onSave }: BacklogPageProps) {
  // What is stored: Back saves when the text differs.
  const [stored, setStored] = useState(initial);
  const [body, setBody] = useState(initial);
  // One after the other, so the last change is what stays stored.
  const saves = useRef<Promise<void>>(Promise.resolve());

  async function save(): Promise<string | null> {
    await saves.current;
    return (await onSave(body)) ? null : SAVE_ERROR;
  }
  const { error, setError } = useSaveOnLeave(body !== stored, save);

  function toggleTask(next: string) {
    setBody(next);
    saves.current = saves.current.then(async () => {
      const ok = await onSave(next);
      if (ok) setStored(next);
      setError(ok ? null : SAVE_ERROR);
    });
  }

  return (
    <Screen
      title="Backlog"
      onBack={onBack}
      footer={error ? <Caption className="text-danger-softFg">{error}</Caption> : undefined}
      fill
    >
      <NotesField
        value={body}
        onChange={setBody}
        onToggleTask={toggleTask}
        placeholder="Schrijf iets…"
      />
    </Screen>
  );
}

/** One page of free text, typed like a note; Back saves. */
export function BacklogScreen() {
  const navigation = useNavigation();
  const { body, error, save } = useBacklog();

  if (body === null) {
    return (
      <Screen title="Backlog" onBack={navigation.goBack}>
        {error ? (
          <Caption className="text-danger-softFg">{error}</Caption>
        ) : (
          <ActivityIndicator color={palette.accent.DEFAULT} className="py-10" />
        )}
      </Screen>
    );
  }
  return <BacklogPage initial={body} onBack={navigation.goBack} onSave={save} />;
}
