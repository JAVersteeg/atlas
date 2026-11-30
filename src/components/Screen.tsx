import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';

interface ScreenProps {
  title: string;
  /** Shows a back arrow, for a page stacked on the tabs. */
  onBack?: () => void;
  /** Icon buttons at the right end of the header. */
  actions?: React.ReactNode;
  /** Makes the title a button with a chevron. */
  onTitlePress?: () => void;
  /** Pinned under the scrolling content, e.g. a save button. */
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/** A page: the shared header, and scrolling content below it. */
export function Screen({ title, onBack, actions, onTitlePress, footer, children }: ScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-surface">
      <ScreenHeader title={title} onBack={onBack} actions={actions} onTitlePress={onTitlePress} />
      <ScrollView
        contentContainerClassName="gap-4 px-4 pb-8 pt-2"
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
      {footer ? (
        <View
          className="gap-2 border-t border-line bg-surface px-4 pt-3"
          style={{ paddingBottom: Math.max(insets.bottom, 12) }}
        >
          {footer}
        </View>
      ) : null}
    </View>
  );
}
