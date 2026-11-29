import { useNavigation } from '@react-navigation/native';
import { Activity } from 'lucide-react-native';

import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';

export function SportScreen() {
  const navigation = useNavigation();

  return (
    <Screen title="Activiteiten" onBack={navigation.goBack}>
      <EmptyState
        icon={Activity}
        title="Nog geen activiteiten"
        body="Je activiteiten en schema's verschijnen hier zodra Garmin gekoppeld is."
      />
    </Screen>
  );
}
