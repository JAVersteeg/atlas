import { ScrollView, View } from 'react-native';

import { ScreenHeader } from '@/components/ScreenHeader';

interface ScreenProps {
  title: string;
  /** Shows a back arrow, for a page stacked on the tabs. */
  onBack?: () => void;
  /** Icon buttons at the right end of the header. */
  actions?: React.ReactNode;
  children: React.ReactNode;
}

/** A page: the shared header, and scrolling content below it. */
export function Screen({ title, onBack, actions, children }: ScreenProps) {
  return (
    <View className="flex-1 bg-surface">
      <ScreenHeader title={title} onBack={onBack} actions={actions} />
      <ScrollView contentContainerClassName="gap-4 px-4 pb-8 pt-2">{children}</ScrollView>
    </View>
  );
}
