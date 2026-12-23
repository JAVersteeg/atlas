import type { NavigatorScreenParams } from '@react-navigation/native';

import type { TodoContext } from '@/features/todos/todoForm';

export type RootTabParamList = {
  'E-mail': undefined;
  Gewoontes: undefined;
  Dashboard: undefined;
  "Todo's": undefined;
  Meer: undefined;
};

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<RootTabParamList>;
  Fitness: undefined;
  Activiteiten: undefined;
  Trainingen: undefined;
  Notities: undefined;
  Backlog: undefined;
  /** `context` labels a new note. */
  NoteEdit: { noteId?: string; context?: TodoContext };
  TodoEdit: { todoId?: string; listId?: string; dueDate?: string };
  TodoLists: undefined;
  EmailMessage: { messageId: string };
  HabitDetail: { habitId: string; name: string };
  ExercisePicker: { day: string };
  Exercise: { exerciseId: string; name: string; day: string };
};
