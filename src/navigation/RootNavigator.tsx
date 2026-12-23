import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { BacklogScreen } from '@/features/backlog/screens/BacklogScreen';
import { DashboardScreen } from '@/features/dashboard/screens/DashboardScreen';
import { EmailMessageScreen } from '@/features/email/screens/EmailMessageScreen';
import { EmailScreen } from '@/features/email/screens/EmailScreen';
import { ExercisePickerScreen } from '@/features/fitness/screens/ExercisePickerScreen';
import { ExerciseScreen } from '@/features/fitness/screens/ExerciseScreen';
import { FitnessScreen } from '@/features/fitness/screens/FitnessScreen';
import { HabitDetailScreen } from '@/features/habits/screens/HabitDetailScreen';
import { HabitsScreen } from '@/features/habits/screens/HabitsScreen';
import { MoreScreen } from '@/features/more/screens/MoreScreen';
import { NoteEditScreen } from '@/features/notes/screens/NoteEditScreen';
import { NotesScreen } from '@/features/notes/screens/NotesScreen';
import { SportScreen } from '@/features/sport/screens/SportScreen';
import { TodoEditScreen } from '@/features/todos/screens/TodoEditScreen';
import { TrainingPlanScreen } from '@/features/training/screens/TrainingPlanScreen';
import { TodoListsScreen } from '@/features/todos/screens/TodoListsScreen';
import { TodosScreen } from '@/features/todos/screens/TodosScreen';
import { TabBar } from '@/navigation/TabBar';
import type { RootStackParamList, RootTabParamList } from '@/navigation/types';

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function TabsNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="Dashboard"
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <TabBar {...props} />}
    >
      <Tab.Screen name="E-mail" component={EmailScreen} />
      {/* Mounted at start-up, not on first visit, so its data is already loaded when you open it. */}
      <Tab.Screen name="Gewoontes" component={HabitsScreen} options={{ lazy: false }} />
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Todo's" component={TodosScreen} />
      <Tab.Screen name="Meer" component={MoreScreen} />
    </Tab.Navigator>
  );
}

/** The tabs, with detail screens stacked on top of them. */
export function RootNavigator() {
  return (
    // Every screen draws its own ScreenHeader, so tabs and stacked screens look the same.
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Tabs" component={TabsNavigator} />
      <Stack.Screen name="Fitness" component={FitnessScreen} />
      <Stack.Screen name="Activiteiten" component={SportScreen} />
      <Stack.Screen name="Trainingen" component={TrainingPlanScreen} />
      <Stack.Screen name="Notities" component={NotesScreen} />
      <Stack.Screen name="Backlog" component={BacklogScreen} />
      <Stack.Screen name="NoteEdit" component={NoteEditScreen} />
      <Stack.Screen name="TodoEdit" component={TodoEditScreen} />
      <Stack.Screen name="TodoLists" component={TodoListsScreen} />
      <Stack.Screen name="EmailMessage" component={EmailMessageScreen} />
      <Stack.Screen name="HabitDetail" component={HabitDetailScreen} />
      <Stack.Screen name="ExercisePicker" component={ExercisePickerScreen} />
      <Stack.Screen name="Exercise" component={ExerciseScreen} />
    </Stack.Navigator>
  );
}
