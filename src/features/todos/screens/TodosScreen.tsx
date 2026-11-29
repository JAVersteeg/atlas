import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { ChevronDown, ChevronRight, Folder, ListTodo, Plus } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';

import { Chip } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { SectionBand } from '@/components/SectionBand';
import { Caption } from '@/components/Typography';
import { TodoRow } from '@/features/todos/components/TodoRow';
import { useTodoLists } from '@/features/todos/hooks/useTodoLists';
import { useTodos } from '@/features/todos/hooks/useTodos';
import { buildPayload, emptyForm, type Todo } from '@/features/todos/todoForm';
import { groupTodos } from '@/features/todos/todoGroups';
import { useToday } from '@/hooks/useToday';
import type { RootStackParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

interface HeaderButtonProps {
  label: string;
  onPress: () => void;
  children: React.ReactNode;
}

function HeaderButton({ label, onPress, children }: HeaderButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center"
    >
      {children}
    </Pressable>
  );
}

/** Open todos grouped by due day, with a quick-add field and a filter per list. */
export function TodosScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const today = useToday();
  const todoState = useTodos();
  const listState = useTodoLists();
  const { reload: reloadTodos } = todoState;
  const { reload: reloadLists } = listState;
  const [listFilter, setListFilter] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);

  // Edits happen on stacked screens, so reload whenever this one comes back into view.
  useFocusEffect(
    useCallback(() => {
      void reloadTodos();
      void reloadLists();
    }, [reloadTodos, reloadLists]),
  );

  const visible = useMemo(
    () => todoState.todos.filter((todo) => listFilter === null || todo.list_id === listFilter),
    [todoState.todos, listFilter],
  );
  const groups = useMemo(
    () =>
      groupTodos(
        visible.filter((todo) => todo.completed_at === null),
        today,
      ),
    [visible, today],
  );
  const completed = useMemo(
    () =>
      visible
        .filter((todo) => todo.completed_at !== null)
        .sort((a, b) => (b.completed_at ?? '').localeCompare(a.completed_at ?? '')),
    [visible],
  );
  const listNames = useMemo(
    () => new Map(listState.lists.map((list) => [list.id, list.name])),
    [listState.lists],
  );
  const showListNames = listFilter === null && listState.lists.length > 1;
  const quickAddList = listFilter ?? listState.lists[0]?.id ?? null;

  const openTodo = useCallback(
    (todoId: string) => navigation.navigate('TodoEdit', { todoId }),
    [navigation],
  );

  async function quickAdd() {
    const result = buildPayload({ ...emptyForm(quickAddList), title: draft });
    if (!result.ok) {
      if (draft.trim()) setAddError(result.error);
      return;
    }
    if (await todoState.addTodo(result.payload)) {
      setDraft('');
      setAddError(null);
    }
  }

  function renderRow(todo: Todo) {
    return (
      <TodoRow
        key={todo.id}
        todo={todo}
        today={today}
        listName={showListNames ? (listNames.get(todo.list_id) ?? null) : null}
        onToggle={todoState.setDone}
        onOpen={openTodo}
      />
    );
  }

  const isLoading = todoState.isLoading || listState.isLoading;
  const error = todoState.error ?? listState.error ?? addError;

  return (
    <Screen
      title="Todo's"
      actions={
        <>
          <HeaderButton label="Lijsten beheren" onPress={() => navigation.navigate('TodoLists')}>
            <Folder size={24} color={palette.white} strokeWidth={2} />
          </HeaderButton>
          <HeaderButton
            label="Todo toevoegen"
            onPress={() => navigation.navigate('TodoEdit', { listId: listFilter ?? undefined })}
          >
            <Plus size={26} color={palette.white} strokeWidth={2.5} />
          </HeaderButton>
        </>
      }
    >
      <TextInput
        accessibilityLabel="Snel een todo toevoegen"
        className="h-11 rounded border border-line bg-surface-muted px-3 font-sans text-base text-ink"
        placeholder="Nieuwe todo…"
        placeholderTextColor={palette.ink.subtle}
        value={draft}
        onChangeText={setDraft}
        onSubmitEditing={quickAdd}
        returnKeyType="done"
        blurOnSubmit={false}
      />
      {listState.lists.length > 1 ? (
        <View className="flex-row flex-wrap gap-2">
          <Chip label="Alles" selected={listFilter === null} onPress={() => setListFilter(null)} />
          {listState.lists.map((list) => (
            <Chip
              key={list.id}
              label={list.name}
              selected={listFilter === list.id}
              onPress={() => setListFilter(list.id)}
            />
          ))}
        </View>
      ) : null}
      {error ? <Caption className="text-danger-softFg">{error}</Caption> : null}
      {isLoading ? (
        <ActivityIndicator color={palette.accent.DEFAULT} className="py-10" />
      ) : groups.length === 0 && completed.length === 0 ? (
        <EmptyState
          icon={ListTodo}
          title="Nog geen todo's"
          body="Typ hierboven een todo, of tik op + voor een einddatum en herinnering."
        />
      ) : (
        <View>
          {groups.map((group) => (
            <View key={group.key}>
              <SectionBand title={group.title} className="-mx-4 px-4" />
              {group.todos.map((todo) => renderRow(todo))}
            </View>
          ))}
          {completed.length > 0 ? (
            <View>
              <Pressable
                accessibilityRole="button"
                onPress={() => setShowDone((previous) => !previous)}
                className="-mx-4 h-9 flex-row items-center gap-1 bg-surface-muted px-4"
              >
                {showDone ? (
                  <ChevronDown size={16} color={palette.ink.subtle} />
                ) : (
                  <ChevronRight size={16} color={palette.ink.subtle} />
                )}
                <Caption className="text-xs font-semibold">Afgerond ({completed.length})</Caption>
              </Pressable>
              {showDone ? completed.map((todo) => renderRow(todo)) : null}
            </View>
          ) : null}
        </View>
      )}
    </Screen>
  );
}
