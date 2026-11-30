import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  CircleCheckBig,
  Ellipsis,
  LayoutDashboard,
  ListTodo,
  type LucideIcon,
  Mail,
} from 'lucide-react-native';
import { View } from 'react-native';

import { DashboardScreen } from '@/features/dashboard/screens/DashboardScreen';
import { EmailMessageScreen } from '@/features/email/screens/EmailMessageScreen';
import { EmailScreen } from '@/features/email/screens/EmailScreen';
import { ExercisePickerScreen } from '@/features/fitness/screens/ExercisePickerScreen';
import { ExerciseScreen } from '@/features/fitness/screens/ExerciseScreen';
import { FitnessScreen } from '@/features/fitness/screens/FitnessScreen';
import { HabitDetailScreen } from '@/features/habits/screens/HabitDetailScreen';
import { HabitsScreen } from '@/features/habits/screens/HabitsScreen';
import { MoreScreen } from '@/features/more/screens/MoreScreen';
import { SportScreen } from '@/features/sport/screens/SportScreen';
import { TodoEditScreen } from '@/features/todos/screens/TodoEditScreen';
import { TrainingPlanScreen } from '@/features/training/screens/TrainingPlanScreen';
import { TodoListsScreen } from '@/features/todos/screens/TodoListsScreen';
import { TodosScreen } from '@/features/todos/screens/TodosScreen';
import type { RootStackParamList, RootTabParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

const ICONS: Record<keyof RootTabParamList, LucideIcon> = {
  'E-mail': Mail,
  Gewoontes: CircleCheckBig,
  Dashboard: LayoutDashboard,
  "Todo's": ListTodo,
  Meer: Ellipsis,
};

function TabsNavigator() {
  return (
    <Tab.Navigator
      initialRouteName="Dashboard"
      screenOptions={({ route }) => {
        const Icon = ICONS[route.name];
        const isCentre = route.name === 'Dashboard';
        return {
          headerShown: false,
          tabBarActiveTintColor: palette.accent.DEFAULT,
          tabBarInactiveTintColor: palette.ink.subtle,
          tabBarStyle: {
            backgroundColor: palette.surface.raised,
            borderTopColor: palette.line.DEFAULT,
          },
          tabBarLabelStyle: { fontFamily: 'Inter', fontWeight: '600' },
          tabBarIcon: ({ color, size, focused }) =>
            isCentre ? (
              // The centre tab sits in a gold disc that rises above the bar.
              <View
                className="-mt-3 h-12 w-12 items-center justify-center rounded-full border-2 border-surface-raised"
                style={{
                  backgroundColor: focused ? palette.accent.DEFAULT : palette.accent.strong,
                }}
              >
                <Icon color={palette.accent.fg} size={size + 2} strokeWidth={2.25} />
              </View>
            ) : (
              <Icon color={color} size={size} strokeWidth={2} />
            ),
        };
      }}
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
      <Stack.Screen name="TodoEdit" component={TodoEditScreen} />
      <Stack.Screen name="TodoLists" component={TodoListsScreen} />
      <Stack.Screen name="EmailMessage" component={EmailMessageScreen} />
      <Stack.Screen name="HabitDetail" component={HabitDetailScreen} />
      <Stack.Screen name="ExercisePicker" component={ExercisePickerScreen} />
      <Stack.Screen name="Exercise" component={ExerciseScreen} />
    </Stack.Navigator>
  );
}
