import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import {
  Activity,
  CircleCheckBig,
  Dumbbell,
  Ellipsis,
  LayoutDashboard,
  type LucideIcon,
} from 'lucide-react-native';

import { DashboardScreen } from '@/features/dashboard/screens/DashboardScreen';
import { ExercisePickerScreen } from '@/features/fitness/screens/ExercisePickerScreen';
import { ExerciseScreen } from '@/features/fitness/screens/ExerciseScreen';
import { FitnessScreen } from '@/features/fitness/screens/FitnessScreen';
import { HabitDetailScreen } from '@/features/habits/screens/HabitDetailScreen';
import { HabitsScreen } from '@/features/habits/screens/HabitsScreen';
import { MoreScreen } from '@/features/more/screens/MoreScreen';
import { SportScreen } from '@/features/sport/screens/SportScreen';
import type { RootStackParamList, RootTabParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

const ICONS: Record<keyof RootTabParamList, LucideIcon> = {
  Dashboard: LayoutDashboard,
  Gewoontes: CircleCheckBig,
  Fitness: Dumbbell,
  Sport: Activity,
  Meer: Ellipsis,
};

function TabsNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => {
        const Icon = ICONS[route.name];
        return {
          headerShown: false,
          tabBarActiveTintColor: palette.accent.DEFAULT,
          tabBarInactiveTintColor: palette.ink.subtle,
          tabBarStyle: {
            backgroundColor: palette.surface.raised,
            borderTopColor: palette.line.DEFAULT,
          },
          tabBarLabelStyle: { fontFamily: 'Inter', fontWeight: '600' },
          tabBarIcon: ({ color, size }) => <Icon color={color} size={size} strokeWidth={2} />,
        };
      }}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      {/* Mounted at start-up, not on first visit, so its data is already loaded when you open it. */}
      <Tab.Screen name="Gewoontes" component={HabitsScreen} options={{ lazy: false }} />
      <Tab.Screen name="Fitness" component={FitnessScreen} />
      <Tab.Screen name="Sport" component={SportScreen} />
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
      <Stack.Screen name="HabitDetail" component={HabitDetailScreen} />
      <Stack.Screen name="ExercisePicker" component={ExercisePickerScreen} />
      <Stack.Screen name="Exercise" component={ExerciseScreen} />
    </Stack.Navigator>
  );
}
