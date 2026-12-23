import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { NotebookPen, Plus } from 'lucide-react-native';
import { useCallback, useMemo } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { EmptyState } from '@/components/EmptyState';
import { HeaderButton } from '@/components/HeaderButton';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { Caption } from '@/components/Typography';
import { NoteRow } from '@/features/notes/components/NoteRow';
import { useNotes } from '@/features/notes/hooks/useNotes';
import { isInContext, splitNotes } from '@/features/notes/noteList';
import { ContextToggle } from '@/features/todos/components/ContextToggle';
import { useContextFilter } from '@/features/todos/hooks/useContextFilter';
import { useToday } from '@/hooks/useToday';
import type { RootStackParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

type NotesScreenProps = NativeStackScreenProps<RootStackParamList, 'Notities'>;

/** The private or the work notes, last edited first, with the favourites above the rest. */
export function NotesScreen({ navigation }: NotesScreenProps) {
  const today = useToday();
  const { notes, isLoading, error, reload } = useNotes();
  const [context, setContext] = useContextFilter(today);
  const { favorites, others } = useMemo(
    () => splitNotes(notes.filter((note) => isInContext(note, context))),
    [notes, context],
  );
  const open = useCallback(
    (noteId: string) => navigation.navigate('NoteEdit', { noteId }),
    [navigation],
  );
  const renderRows = (items: typeof notes) =>
    items.map((note) => <NoteRow key={note.id} note={note} today={today} onOpen={open} />);

  return (
    <Screen
      title="Notities"
      onBack={navigation.goBack}
      onRefresh={reload}
      headerCenter={<ContextToggle value={context} onChange={setContext} />}
      actions={
        <HeaderButton
          icon={Plus}
          label="Notitie toevoegen"
          onPress={() => navigation.navigate('NoteEdit', { context })}
        />
      }
    >
      {error ? <Caption className="text-danger-softFg">{error}</Caption> : null}
      {isLoading ? (
        <ActivityIndicator color={palette.accent.DEFAULT} className="py-10" />
      ) : favorites.length + others.length === 0 ? (
        error ? null : (
          <EmptyState
            icon={NotebookPen}
            title={context === 'work' ? 'Nog geen werknotities' : 'Nog geen notities'}
            body="Voeg er een toe met de plus."
          />
        )
      ) : (
        <View>
          {favorites.length > 0 ? (
            <>
              <SectionHeader title="Favorieten" />
              {renderRows(favorites)}
              {others.length > 0 ? <SectionHeader title="Overige" className="mt-2" /> : null}
            </>
          ) : null}
          {renderRows(others)}
        </View>
      )}
    </Screen>
  );
}
