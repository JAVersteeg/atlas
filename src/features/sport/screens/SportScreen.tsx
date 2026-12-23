import { useNavigation } from '@react-navigation/native';
import { getISODay } from 'date-fns';
import { View } from 'react-native';

import { Scale } from '@/components/Scale';
import { Screen } from '@/components/Screen';
import { Caption, SectionTitle } from '@/components/Typography';
import { useToday } from '@/hooks/useToday';
import { fromDayKey } from '@/lib/days';
import { palette } from '@/theme/palette';

const WEEKDAYS = ['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'];

/** Garmin's activities; until that is connected, an empty week. */
export function SportScreen() {
  const navigation = useNavigation();
  const weekday = getISODay(fromDayKey(useToday()));

  return (
    <Screen title="Activiteiten" onBack={navigation.goBack}>
      <Scale
        label="Deze week, nog zonder activiteiten"
        domain={[0.6, 7.4]}
        ticks={WEEKDAYS.map((label, index) => ({
          at: index + 1,
          label,
          color: index + 1 === weekday ? palette.ink.DEFAULT : undefined,
        }))}
        height={62}
        baseline={36}
        needle={weekday}
      />
      <View className="gap-1.5">
        <SectionTitle>Nog geen activiteiten</SectionTitle>
        <Caption className="text-base">
          Je activiteiten en schema&apos;s verschijnen hier zodra Garmin gekoppeld is.
        </Caption>
      </View>
    </Screen>
  );
}
