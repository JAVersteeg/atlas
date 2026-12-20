import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { CheckCheck, ChevronLeft, ChevronRight, Folder, ListTodo, Plus } from 'lucide-react-native';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';

import { Chip } from '@/components/Chip';
import { DropdownMenu } from '@/components/DropdownMenu';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { SectionBand } from '@/components/SectionBand';
import { Caption } from '@/components/Typography';
import { SuggestionRow } from '@/features/todos/components/SuggestionRow';
import { TodoRow } from '@/features/todos/components/TodoRow';
import { useTodoLists } from '@/features/todos/hooks/useTodoLists';
import { useTodoSettings } from '@/features/todos/hooks/useTodoSettings';
import { type TodoSuggestion, useTodoSuggestions } from '@/features/todos/hooks/useTodoSuggestions';
import { useTodos } from '@/features/todos/hooks/useTodos';
import {
  buildPayload,
  emptyForm,
  TODO_CONTEXT_LABELS,
  todoContext,
  type Todo,
  type TodoContext,
} from '@/features/todos/todoForm';
import { LIST_SOMEDAY } from '@/features/todos/notionImport';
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
  const suggestionState = useTodoSuggestions();
  const { reload: reloadTodos } = todoState;
  const { reload: reloadLists } = listState;
  const { reload: reloadSuggestions } = suggestionState;
  const {
    allIsFavorite,
    lastListId: listFilter,
    reload: reloadSettings,
    selectList,
  } = useTodoSettings();
  const setListFilter = useCallback(
    (listId: string | null) => void selectList(listId),
    [selectList],
  );
  const [draft, setDraft] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [contextFilter, setContextFilter] = useState<TodoContext | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [showOtherLists, setShowOtherLists] = useState(false);
  // Sections that fold away; the far-off "later" starts folded.
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set(['later']));

  // Edits happen on stacked screens, so reload whenever this one comes back into view.
  useFocusEffect(
    useCallback(() => {
      void reloadTodos();
      void reloadLists();
      void reloadSettings();
      void reloadSuggestions();
    }, [reloadTodos, reloadLists, reloadSettings, reloadSuggestions]),
  );

  const visible = useMemo(
    () =>
      todoState.todos.filter(
        (todo) =>
          (listFilter === null || todo.list_id === listFilter) &&
          (contextFilter === null || todoContext(todo) === contextFilter),
      ),
    [todoState.todos, listFilter, contextFilter],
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
  // The picker shows the favourites; the rest sit behind an arrow, and "Alles" joins the front of the
  // row when it is opened. A picked list always shows.
  const favoriteLists = listState.lists.filter(
    (list) => list.is_favorite || list.id === listFilter,
  );
  const otherLists = listState.lists.filter((list) => !favoriteLists.includes(list));
  const showListNames = listFilter === null && listState.lists.length > 1;
  const quickAddList = listFilter ?? listState.lists[0]?.id ?? null;

  const openTodo = useCallback(
    (todoId: string) => navigation.navigate('TodoEdit', { todoId }),
    [navigation],
  );

  async function quickAdd() {
    const result = buildPayload({
      ...emptyForm(quickAddList),
      context: contextFilter ?? 'private',
      title: draft,
    });
    if (!result.ok) {
      if (draft.trim()) setAddError(result.error);
      return;
    }
    if (await todoState.addTodo(result.payload)) {
      setDraft('');
      setAddError(null);
    }
  }

  async function acceptSuggestion(suggestion: TodoSuggestion) {
    if (await suggestionState.accept(suggestion, quickAddList)) void reloadTodos();
  }

  function renderRow(todo: Todo, isLast: boolean) {
    return (
      <TodoRow
        key={todo.id}
        todo={todo}
        isLast={isLast}
        today={today}
        listName={showListNames ? (listNames.get(todo.list_id) ?? null) : null}
        onToggle={todoState.setDone}
        onOpen={openTodo}
      />
    );
  }

  function toggleFolded(key: string) {
    setFolded((previous) => {
      const next = new Set(previous);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }

  /** One section: a band and its rows; later, no-date and finished sections fold away. */
  function renderSection(key: string, title: string, todos: Todo[]) {
    // On the Ooit list nearly everything has no date, so that section never folds.
    const onSomedayList = listFilter !== null && listNames.get(listFilter) === LIST_SOMEDAY;
    const foldable = key === 'later' || key === 'done' || (key === 'none' && !onSomedayList);
    const open = !foldable || !folded.has(key);
    return (
      <View key={key}>
        <SectionBand
          title={title}
          className="-mx-4 px-4"
          onToggle={foldable ? () => toggleFolded(key) : undefined}
          open={open}
          count={foldable ? todos.length : undefined}
        />
        {open ? todos.map((todo, index) => renderRow(todo, index === todos.length - 1)) : null}
      </View>
    );
  }

  const isLoading = todoState.isLoading || listState.isLoading;
  const error = todoState.error ?? listState.error ?? suggestionState.error ?? addError;

  return (
    <Screen
      title="Todo's"
      actions={
        <>
          <HeaderButton
            label="Todo toevoegen"
            onPress={() => navigation.navigate('TodoEdit', { listId: listFilter ?? undefined })}
          >
            <Plus size={26} color={palette.white} strokeWidth={2.5} />
          </HeaderButton>
          <DropdownMenu
            items={[
              {
                label: 'Lijsten beheren',
                icon: Folder,
                onPress: () => navigation.navigate('TodoLists'),
              },
              {
                label: showDone ? "Afgeronde todo's verbergen" : "Afgeronde todo's tonen",
                icon: CheckCheck,
                onPress: () => setShowDone((previous) => !previous),
              },
            ]}
          />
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
      <View className="flex-row flex-wrap gap-2">
        <Chip
          label="Alles"
          selected={contextFilter === null}
          onPress={() => setContextFilter(null)}
        />
        {(['private', 'work'] as const).map((context) => (
          <Chip
            key={context}
            label={TODO_CONTEXT_LABELS[context]}
            selected={contextFilter === context}
            onPress={() => setContextFilter(context)}
          />
        ))}
      </View>
      {listState.lists.length > 1 ? (
        <View className="flex-row flex-wrap gap-2">
          {allIsFavorite || showOtherLists ? (
            <Chip
              label="Alles"
              selected={listFilter === null}
              onPress={() => setListFilter(null)}
            />
          ) : null}
          {favoriteLists.map((list) => (
            <Chip
              key={list.id}
              label={list.name}
              selected={listFilter === list.id}
              onPress={() => setListFilter(list.id)}
            />
          ))}
          {otherLists.length > 0 || !allIsFavorite ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                showOtherLists ? 'Andere lijsten verbergen' : 'Andere lijsten tonen'
              }
              accessibilityState={{ expanded: showOtherLists }}
              onPress={() => setShowOtherLists((previous) => !previous)}
              className="h-9 w-9 items-center justify-center"
            >
              {showOtherLists ? (
                <ChevronLeft size={18} color={palette.ink.subtle} strokeWidth={2.5} />
              ) : (
                <ChevronRight size={18} color={palette.ink.subtle} strokeWidth={2.5} />
              )}
            </Pressable>
          ) : null}
          {showOtherLists
            ? otherLists.map((list) => (
                <Chip
                  key={list.id}
                  label={list.name}
                  selected={false}
                  onPress={() => setListFilter(list.id)}
                />
              ))
            : null}
        </View>
      ) : null}
      {error ? <Caption className="text-danger-softFg">{error}</Caption> : null}
      {suggestionState.suggestions.length > 0 ? (
        <View>
          <SectionBand
            title="Uit je e-mail"
            className="-mx-4 px-4"
            count={suggestionState.suggestions.length}
          />
          {suggestionState.suggestions.map((suggestion, index) => (
            <SuggestionRow
              key={suggestion.id}
              suggestion={suggestion}
              isLast={index === suggestionState.suggestions.length - 1}
              onAccept={acceptSuggestion}
              onDismiss={suggestionState.dismiss}
              onOpenMail={(messageId) => navigation.navigate('EmailMessage', { messageId })}
            />
          ))}
        </View>
      ) : null}
      {isLoading ? (
        <ActivityIndicator color={palette.accent.DEFAULT} className="py-10" />
      ) : groups.length === 0 && !(showDone && completed.length > 0) ? (
        <EmptyState
          icon={ListTodo}
          title="Nog geen todo's"
          body="Typ hierboven een todo, of tik op + voor een einddatum en herinnering."
        />
      ) : (
        <View>
          {groups.map((group) => renderSection(group.key, group.title, group.todos))}
          {showDone && completed.length > 0 ? renderSection('done', 'Afgerond', completed) : null}
        </View>
      )}
    </Screen>
  );
}
