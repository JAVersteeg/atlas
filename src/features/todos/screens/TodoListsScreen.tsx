import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, TextInput, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { Caption } from '@/components/Typography';
import { useTodoLists, type TodoList } from '@/features/todos/hooks/useTodoLists';
import type { RootStackParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

type TodoListsScreenProps = NativeStackScreenProps<RootStackParamList, 'TodoLists'>;

interface ListRowProps {
  list: TodoList;
  /** The last list can't be deleted: todos always belong to a list. */
  canDelete: boolean;
  onRename: (name: string) => void;
  onDelete: () => void;
}

function ListRow({ list, canDelete, onRename, onDelete }: ListRowProps) {
  const [name, setName] = useState(list.name);

  return (
    <View className="flex-row items-center border-b border-line">
      <TextInput
        accessibilityLabel={`Naam van ${list.name}`}
        className="h-12 flex-1 font-sans text-base text-ink"
        value={name}
        onChangeText={setName}
        onEndEditing={() => {
          if (name.trim() && name.trim() !== list.name) onRename(name);
          else setName(list.name);
        }}
      />
      {canDelete ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${list.name} verwijderen`}
          onPress={onDelete}
          className="h-12 w-12 items-center justify-center"
        >
          <Trash2 size={20} color={palette.ink.subtle} strokeWidth={2} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Add, rename and delete the todo lists. */
export function TodoListsScreen({ navigation }: TodoListsScreenProps) {
  const { lists, isLoading, error, addList, renameList, deleteList } = useTodoLists();
  const [draft, setDraft] = useState('');

  function confirmDelete(list: TodoList) {
    Alert.alert('Lijst verwijderen?', `${list.name} en alle todo's erin worden verwijderd.`, [
      { text: 'Annuleren', style: 'cancel' },
      { text: 'Verwijderen', style: 'destructive', onPress: () => void deleteList(list.id) },
    ]);
  }

  async function add() {
    if (await addList(draft)) setDraft('');
  }

  return (
    <Screen title="Lijsten" onBack={navigation.goBack}>
      <TextInput
        accessibilityLabel="Nieuwe lijst"
        className="h-11 rounded border border-line bg-surface-muted px-3 font-sans text-base text-ink"
        placeholder="Nieuwe lijst…"
        placeholderTextColor={palette.ink.subtle}
        value={draft}
        onChangeText={setDraft}
        onSubmitEditing={add}
        returnKeyType="done"
      />
      {error ? <Caption className="text-danger-softFg">{error}</Caption> : null}
      {isLoading ? (
        <ActivityIndicator color={palette.accent.DEFAULT} className="py-10" />
      ) : (
        <View>
          {lists.map((list) => (
            <ListRow
              key={list.id}
              list={list}
              canDelete={lists.length > 1}
              onRename={(name) => void renameList(list.id, name)}
              onDelete={() => confirmDelete(list)}
            />
          ))}
          <Text className="pt-3 text-xs text-ink-subtle">Tik op een naam om die te wijzigen.</Text>
        </View>
      )}
    </Screen>
  );
}
