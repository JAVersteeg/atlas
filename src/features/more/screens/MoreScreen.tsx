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
  ListPlus,
  type LucideIcon,
  NotebookPen,
} from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Screen } from '@/components/Screen';
import { SectionHeader } from '@/components/SectionHeader';
import { SmallHeader } from '@/components/Typography';
import type { RootStackParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

interface Section {
  title: string;
  icon: LucideIcon;
  route: 'Notities' | 'Backlog' | 'Fitness' | 'Trainingen' | 'Activiteiten';
}

/** In alphabetical order; the backlog stands apart, below them. */
const SECTIONS: Section[] = [
  { title: 'Activiteiten', icon: Activity, route: 'Activiteiten' },
  { title: 'Fitness', icon: Dumbbell, route: 'Fitness' },
  { title: 'Notities', icon: NotebookPen, route: 'Notities' },
  { title: 'Trainingen plannen', icon: CalendarCheck, route: 'Trainingen' },
];
const BACKLOG: Section = { title: 'Backlog', icon: ListPlus, route: 'Backlog' };

const UPCOMING: Omit<Section, 'route'>[] = [
  { title: 'Agenda', icon: CalendarDays },
  { title: 'Drive', icon: FolderOpen },
  { title: "Foto's en reizen", icon: Images },
];

function SectionRow({ title, icon: Icon, route }: Section) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => navigation.navigate(route)}
      className="h-[54px] flex-row items-center gap-4 border-b border-line active:bg-surface-muted"
    >
      <Icon size={19} color={palette.accent.DEFAULT} strokeWidth={1.5} />
      <SmallHeader className="flex-1 text-[17px] leading-[22px]">{title}</SmallHeader>
      <ChevronRight size={16} color={palette.ink.faint} strokeWidth={1.5} />
    </Pressable>
  );
}

/** An index of everything without a tab of its own. */
export function MoreScreen() {
  return (
    <Screen title="Meer">
      <View>
        {SECTIONS.map((section) => (
          <SectionRow key={section.route} {...section} />
        ))}
        {/* With the last row's own line this makes two. */}
        <View className="mt-1 border-t border-line">
          <SectionRow {...BACKLOG} />
        </View>
      </View>
      <View>
        <SectionHeader title="Binnenkort" />
        {UPCOMING.map(({ title, icon: Icon }) => (
          <View key={title} className="h-[46px] flex-row items-center gap-4 border-b border-line">
            <Icon size={19} color={palette.ink.faint} strokeWidth={1.5} />
            <SmallHeader className="text-ink-subtle">{title}</SmallHeader>
          </View>
        ))}
      </View>
    </Screen>
  );
}
