import type { NavigatorScreenParams } from '@react-navigation/native';

export type RootTabParamList = {
  Dashboard: undefined;
  Gewoontes: undefined;
  Fitness: undefined;
  Sport: undefined;
  Meer: undefined;
};

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<RootTabParamList>;
  HabitDetail: { habitId: string; name: string };
  ExercisePicker: { day: string };
  Exercise: { exerciseId: string; name: string; day: string };
};
