import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  Activity,
  CalendarCheck,
  CalendarDays,
  ChevronRight,
  Dumbbell,
  FolderOpen,
  Images,
  type LucideIcon,
  NotebookPen,
} from 'lucide-react-native';
import { Pressable } from 'react-native';

import { Screen } from '@/components/Screen';
import { SectionCard } from '@/components/SectionCard';
import { Text } from '@/components/Text';
import { Caption } from '@/components/Typography';
import type { RootStackParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

interface Section {
  title: string;
  icon: LucideIcon;
  /** The screen it opens; without one the row is still to come. */
  route?: 'Fitness' | 'Activiteiten' | 'Trainingen';
}

const SECTIONS: Section[] = [
  { title: 'Fitness', icon: Dumbbell, route: 'Fitness' },
  { title: 'Trainingen plannen', icon: CalendarCheck, route: 'Trainingen' },
  { title: 'Activiteiten', icon: Activity, route: 'Activiteiten' },
  { title: 'Agenda', icon: CalendarDays },
  { title: 'Notities', icon: NotebookPen },
  { title: 'Drive', icon: FolderOpen },
  { title: "Foto's en reizen", icon: Images },
];

export function MoreScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();

  return (
    <Screen title="Meer">
      <SectionCard padding="" className="overflow-hidden">
        {SECTIONS.map(({ title, icon: Icon, route }, index) => (
          <Pressable
            key={title}
            accessibilityRole="button"
            disabled={!route}
            onPress={route ? () => navigation.navigate(route) : undefined}
            className={`flex-row items-center gap-3 px-4 py-3.5 ${index > 0 ? 'border-t border-line' : ''}`}
          >
            <Icon size={20} color={palette.ink.muted} strokeWidth={2} />
            <Text className="flex-1 text-base">{title}</Text>
            {route ? null : <Caption>Binnenkort</Caption>}
            <ChevronRight size={18} color={palette.ink.faint} />
          </Pressable>
        ))}
      </SectionCard>
    </Screen>
  );
}
