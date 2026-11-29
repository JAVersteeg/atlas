import { Mail } from 'lucide-react-native';

import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';

export function EmailScreen() {
  return (
    <Screen title="E-mail">
      <EmptyState
        icon={Mail}
        title="Nog geen e-mail"
        body="Je mailbox verschijnt hier zodra de koppeling met je e-mailaccount klaar is."
      />
    </Screen>
  );
}
