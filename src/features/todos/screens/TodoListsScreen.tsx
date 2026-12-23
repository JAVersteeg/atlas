import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Plus, Star, Trash2 } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { Caption } from '@/components/Typography';
import { useTodoLists, type TodoList } from '@/features/todos/hooks/useTodoLists';
import { useTodoSettings } from '@/features/todos/hooks/useTodoSettings';
import type { RootStackParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

type TodoListsScreenProps = NativeStackScreenProps<RootStackParamList, 'TodoLists'>;

interface FavoriteButtonProps {
  name: string;
  active: boolean;
  onPress: () => void;
}

function FavoriteButton({ name, active, onPress }: FavoriteButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={active ? `${name} uit favorieten halen` : `${name} favoriet maken`}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      className="-ml-3 h-11 w-11 items-center justify-center active:opacity-60"
    >
      <Star
        size={17}
        color={active ? palette.accent.DEFAULT : palette.ink.subtle}
        fill={active ? palette.accent.DEFAULT : 'none'}
        strokeWidth={1.5}
      />
    </Pressable>
  );
}

interface AllRowProps {
  isFavorite: boolean;
  onToggleFavorite: () => void;
}

/** "Alles" is every list at once: it can be a favourite, but never renamed or deleted. */
function AllRow({ isFavorite, onToggleFavorite }: AllRowProps) {
  return (
    <View className="h-[46px] flex-row items-center gap-1 border-b border-line">
      <FavoriteButton name="Alles" active={isFavorite} onPress={onToggleFavorite} />
      <Text className="flex-1">Alles</Text>
    </View>
  );
}

interface ListRowProps {
  list: TodoList;
  /** The last list can't be deleted: todos always belong to a list. */
  canDelete: boolean;
  onRename: (name: string) => void;
  onToggleFavorite: () => void;
  onDelete: () => void;
}

function ListRow({ list, canDelete, onRename, onToggleFavorite, onDelete }: ListRowProps) {
  const [name, setName] = useState(list.name);
  // Always the latest, so leaving the screen with the keyboard still open saves too.
  const latest = useRef({ name, saved: list.name, onRename });
  useEffect(() => {
    latest.current = { name, saved: list.name, onRename };
  });

  function commit() {
    const { name: typed, saved, onRename: rename } = latest.current;
    if (typed.trim() && typed.trim() !== saved) rename(typed);
    else setName(saved);
  }

  useEffect(
    () => () => {
      const { name: typed, saved, onRename: rename } = latest.current;
      if (typed.trim() && typed.trim() !== saved) rename(typed);
    },
    [],
  );

  return (
    <View className="h-[46px] flex-row items-center gap-1 border-b border-line">
      <FavoriteButton name={list.name} active={list.is_favorite} onPress={onToggleFavorite} />
      <TextInput
        accessibilityLabel={`Naam van ${list.name}`}
        className="h-[46px] flex-1 p-0 font-sans text-base text-ink"
        value={name}
        onChangeText={setName}
        onBlur={commit}
        onSubmitEditing={commit}
        returnKeyType="done"
      />
      {canDelete ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${list.name} verwijderen`}
          onPress={onDelete}
          className="-mr-3 h-11 w-11 items-center justify-center active:opacity-60"
        >
          <Trash2 size={16} color={palette.ink.faint} strokeWidth={1.5} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Add, rename and delete the todo lists. */
export function TodoListsScreen({ navigation }: TodoListsScreenProps) {
  const { lists, isLoading, error, addList, renameList, setFavorite, deleteList } = useTodoLists();
  const { allIsFavorite, setAllFavorite } = useTodoSettings();
  const [draft, setDraft] = useState('');
  const [deleting, setDeleting] = useState<TodoList | null>(null);

  async function add() {
    if (await addList(draft)) setDraft('');
  }

  return (
    <Screen title="Lijsten" onBack={navigation.goBack}>
      <View className="h-[46px] flex-row items-center border-b border-line">
        <TextInput
          accessibilityLabel="Nieuwe lijst"
          className="h-[46px] flex-1 p-0 font-sans text-base text-ink"
          placeholder="Nieuwe lijst…"
          placeholderTextColor={palette.ink.subtle}
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={add}
          returnKeyType="done"
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Lijst toevoegen"
          disabled={!draft.trim()}
          onPress={() => void add()}
          className="-mr-3 h-11 w-11 items-center justify-center active:opacity-60"
        >
          <Plus
            size={18}
            color={draft.trim() ? palette.accent.DEFAULT : palette.ink.faint}
            strokeWidth={1.5}
          />
        </Pressable>
      </View>
      {error ? <Caption className="text-danger-softFg">{error}</Caption> : null}
      {isLoading ? (
        <ActivityIndicator color={palette.accent.DEFAULT} className="py-10" />
      ) : (
        <View>
          <AllRow
            isFavorite={allIsFavorite}
            onToggleFavorite={() => void setAllFavorite(!allIsFavorite)}
          />
          {lists.map((list) => (
            <ListRow
              key={list.id}
              list={list}
              canDelete={lists.length > 1}
              onRename={(name) => void renameList(list.id, name)}
              onToggleFavorite={() => void setFavorite(list.id, !list.is_favorite)}
              onDelete={() => setDeleting(list)}
            />
          ))}
        </View>
      )}
      {deleting ? (
        <ConfirmDialog
          title="Lijst verwijderen?"
          body={`${deleting.name} en alle todo's erin worden verwijderd.`}
          confirmLabel="Verwijderen"
          onConfirm={() => {
            void deleteList(deleting.id);
            setDeleting(null);
          }}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </Screen>
  );
}
