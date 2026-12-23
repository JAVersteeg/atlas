import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  CheckCheck,
  ChevronDown,
  ChevronRight,
  Folder,
  ListFilter,
  ListTodo,
  Mail,
  Plus,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import Animated, { FadeOut, LinearTransition } from 'react-native-reanimated';

import { DropdownMenu } from '@/components/DropdownMenu';
import { EmptyState } from '@/components/EmptyState';
import { HeaderButton } from '@/components/HeaderButton';
import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { Text } from '@/components/Text';
import { Caption } from '@/components/Typography';
import { ContextToggle } from '@/features/todos/components/ContextToggle';
import { ListPickerDialog } from '@/features/todos/components/ListPickerDialog';
import { SuggestionRow } from '@/features/todos/components/SuggestionRow';
import { TodoHorizon } from '@/features/todos/components/TodoHorizon';
import { TodoRow } from '@/features/todos/components/TodoRow';
import { useContextFilter } from '@/features/todos/hooks/useContextFilter';
import { type TodoList, useTodoLists } from '@/features/todos/hooks/useTodoLists';
import { useTodoSettings } from '@/features/todos/hooks/useTodoSettings';
import { type TodoSuggestion, useTodoSuggestions } from '@/features/todos/hooks/useTodoSuggestions';
import { useTodos } from '@/features/todos/hooks/useTodos';
import { buildPayload, emptyForm, todoContext, type Todo } from '@/features/todos/todoForm';
import { LIST_GENERAL, LIST_SOMEDAY } from '@/features/todos/notionImport';
import { groupTodos } from '@/features/todos/todoGroups';
import { useToday } from '@/hooks/useToday';
import type { RootStackParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

/** How long a checked-off todo stays in place, as done, before it leaves its group. */
const CHECK_OFF_PAUSE_MS = 700;

/** Open todos grouped by due day, with a quick-add field and a list filter beside it. */
export function TodosScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const today = useToday();
  const todoState = useTodos();
  const listState = useTodoLists();
  const suggestionState = useTodoSuggestions();
  const { reload: reloadTodos } = todoState;
  const { reload: reloadLists } = listState;
  const { reload: reloadSuggestions } = suggestionState;
  const { lastListId: listFilter, reload: reloadSettings, selectList } = useTodoSettings();
  const [contextFilter, changeContext] = useContextFilter(today);
  const [draft, setDraft] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);
  const [pickingList, setPickingList] = useState(false);
  // Sections that fold away; the far-off "later" and the mail's suggestions start folded.
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set(['later', 'mail']));

  // Edits happen on stacked screens, so reload whenever this one comes back into view.
  useFocusEffect(
    useCallback(() => {
      void reloadTodos();
      void reloadLists();
      void reloadSettings();
      void reloadSuggestions();
    }, [reloadTodos, reloadLists, reloadSettings, reloadSuggestions]),
  );

  // A todo just checked off stays in its group, shown as done, until the pause is over.
  const [justDone, setJustDone] = useState<ReadonlySet<string>>(new Set());
  const doneTimers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  useEffect(
    () => () => {
      doneTimers.current.forEach(clearTimeout);
    },
    [],
  );
  const { setDone: storeDone } = todoState;
  const setDone = useCallback(
    (todoId: string, done: boolean) => {
      const timers = doneTimers.current;
      clearTimeout(timers.get(todoId));
      const keep = (add: boolean) =>
        setJustDone((previous) => {
          const next = new Set(previous);
          if (add) next.add(todoId);
          else next.delete(todoId);
          return next;
        });
      if (done) {
        keep(true);
        timers.set(
          todoId,
          setTimeout(() => keep(false), CHECK_OFF_PAUSE_MS),
        );
      } else {
        keep(false);
      }
      void storeDone(todoId, done);
    },
    [storeDone],
  );

  const visible = useMemo(
    () =>
      todoState.todos.filter(
        (todo) =>
          (listFilter === null || todo.list_id === listFilter) &&
          todoContext(todo) === contextFilter,
      ),
    [todoState.todos, listFilter, contextFilter],
  );
  const groups = useMemo(
    () =>
      groupTodos(
        visible.filter((todo) => todo.completed_at === null || justDone.has(todo.id)),
        today,
      ),
    [visible, justDone, today],
  );
  const open = useMemo(() => visible.filter((todo) => todo.completed_at === null), [visible]);
  const completed = useMemo(
    () =>
      visible
        .filter((todo) => todo.completed_at !== null && !justDone.has(todo.id))
        .sort((a, b) => (b.completed_at ?? '').localeCompare(a.completed_at ?? '')),
    [visible, justDone],
  );
  const listNames = useMemo(
    () => new Map(listState.lists.map((list) => [list.id, list.name])),
    [listState.lists],
  );
  // The filter lists Algemeen first, then the favourites, then the rest.
  const pickerLists = useMemo(() => {
    const rank = (list: TodoList) => (list.name === LIST_GENERAL ? 0 : list.is_favorite ? 1 : 2);
    return [...listState.lists].sort((a, b) => rank(a) - rank(b));
  }, [listState.lists]);
  const showListNames = listFilter === null && listState.lists.length > 1;
  // On "Alle lijsten", quick-add files under Algemeen.
  const quickAddList =
    listFilter ??
    listState.lists.find((list) => list.name === LIST_GENERAL)?.id ??
    listState.lists[0]?.id ??
    null;
  const quickAddListName = quickAddList ? listNames.get(quickAddList) : undefined;

  function pickList(listId: string | null) {
    setPickingList(false);
    void selectList(listId);
  }

  const openTodo = useCallback(
    (todoId: string) => navigation.navigate('TodoEdit', { todoId }),
    [navigation],
  );

  async function quickAdd() {
    const result = buildPayload({
      ...emptyForm(quickAddList),
      context: contextFilter,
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

  function renderRow(todo: Todo) {
    // Algemeen is the default home, so only other lists are named.
    const listName = showListNames ? (listNames.get(todo.list_id) ?? null) : null;
    return (
      <Animated.View
        key={todo.id}
        exiting={FadeOut.duration(220)}
        layout={LinearTransition.duration(220)}
      >
        <TodoRow
          todo={todo}
          today={today}
          listName={listName === LIST_GENERAL ? null : listName}
          onToggle={setDone}
          onOpen={openTodo}
        />
      </Animated.View>
    );
  }

  function toggleFolded(key: string) {
    setFolded((previous) => {
      const next = new Set(previous);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  }

  /** One section: a heading and its rows; later, no-date and finished sections fold away. */
  function renderSection(key: string, title: string, todos: Todo[]) {
    // On the Ooit list nearly everything has no date, so that section never folds.
    const onSomedayList = listFilter !== null && listNames.get(listFilter) === LIST_SOMEDAY;
    const foldable = key === 'later' || key === 'done' || (key === 'none' && !onSomedayList);
    const isOpen = !foldable || !folded.has(key);
    return (
      <View key={key}>
        <SectionHeader
          title={title}
          className="mt-3"
          titleClassName={key === 'today' ? 'text-accent' : ''}
          onToggle={foldable ? () => toggleFolded(key) : undefined}
          open={isOpen}
          count={foldable || key === 'week' ? todos.length : undefined}
        />
        {isOpen ? todos.map(renderRow) : null}
      </View>
    );
  }

  const showSuggestions = !folded.has('mail');
  const SuggestionChevron = showSuggestions ? ChevronDown : ChevronRight;
  const isLoading = todoState.isLoading || listState.isLoading;
  const error = todoState.error ?? listState.error ?? suggestionState.error ?? addError;

  return (
    <Screen
      title="Todo's"
      headerCenter={<ContextToggle value={contextFilter} onChange={changeContext} />}
      actions={
        <>
          <HeaderButton
            icon={Plus}
            label="Todo toevoegen"
            onPress={() => navigation.navigate('TodoEdit', { listId: listFilter ?? undefined })}
          />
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
      <TodoHorizon todos={open} today={today} />
      <View className="h-[46px] flex-row items-center border-b border-line">
        <TextInput
          accessibilityLabel="Snel een todo toevoegen"
          className="h-[46px] flex-1 p-0 font-sans text-base text-ink"
          placeholder={quickAddListName ? `Nieuwe todo in ${quickAddListName}…` : 'Nieuwe todo…'}
          placeholderTextColor={palette.ink.subtle}
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={quickAdd}
          returnKeyType="done"
          blurOnSubmit={false}
        />
        {listState.lists.length > 1 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Lijst kiezen, nu ${listFilter === null ? 'alle lijsten' : (listNames.get(listFilter) ?? '')}`}
            onPress={() => setPickingList(true)}
            className="-mr-3 h-11 w-11 items-center justify-center active:opacity-60"
          >
            <ListFilter
              size={18}
              color={listFilter === null ? palette.ink.muted : palette.accent.DEFAULT}
              strokeWidth={1.5}
            />
          </Pressable>
        ) : null}
      </View>
      {pickingList ? (
        <ListPickerDialog
          lists={pickerLists}
          value={listFilter}
          onSelect={pickList}
          onSelectAll={() => pickList(null)}
          onClose={() => setPickingList(false)}
        />
      ) : null}
      {error ? <Caption className="text-danger-softFg">{error}</Caption> : null}
      {suggestionState.suggestions.length > 0 ? (
        <View>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: showSuggestions }}
            onPress={() => toggleFolded('mail')}
            className="h-[46px] flex-row items-center gap-3 border-b border-line active:opacity-60"
          >
            <Mail size={16} color={palette.accent.DEFAULT} strokeWidth={1.5} />
            <Text className="flex-1 text-ink-muted">
              {suggestionState.suggestions.length === 1
                ? '1 voorstel uit je e-mail'
                : `${suggestionState.suggestions.length} voorstellen uit je e-mail`}
            </Text>
            <SuggestionChevron size={15} color={palette.ink.faint} strokeWidth={1.5} />
          </Pressable>
          {(showSuggestions ? suggestionState.suggestions : []).map((suggestion) => (
            <SuggestionRow
              key={suggestion.id}
              suggestion={suggestion}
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
