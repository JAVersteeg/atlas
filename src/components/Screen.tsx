import { useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/ScreenHeader';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import { palette } from '@/theme/palette';

interface ScreenProps {
  title: string;
  /** Shows a back arrow, for a page stacked on the tabs. */
  onBack?: () => void;
  /** Icon buttons at the right end of the header. */
  actions?: React.ReactNode;
  /** Makes the title a button with a chevron. */
  onTitlePress?: () => void;
  /** Centred in the header, e.g. a small switch. */
  headerCenter?: React.ReactNode;
  /** Pinned under the scrolling content, e.g. a save button. */
  footer?: React.ReactNode;
  /** Scroll room under the content as tall as the keyboard, so the last line can rise above it. */
  roomBelow?: boolean;
  /** Pulling the content down calls this; the spinner shows until it resolves. */
  onRefresh?: () => Promise<void>;
  children: React.ReactNode;
}

const BOTTOM_PADDING = 32;

/** On top of the keyboard's height, so the last line clears it with room to spare. */
const KEYBOARD_CLEARANCE = 96;

/** A page: the shared header, and scrolling content below it. */
export function Screen({
  title,
  onBack,
  actions,
  onTitlePress,
  headerCenter,
  footer,
  roomBelow,
  onRefresh,
  children,
}: ScreenProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const keyboardHeight = useKeyboardHeight();

  async function refresh() {
    if (!onRefresh) return;
    setIsRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setIsRefreshing(false);
    }
  }

  return (
    <View className="flex-1 bg-surface">
      <ScreenHeader
        title={title}
        onBack={onBack}
        actions={actions}
        onTitlePress={onTitlePress}
        center={headerCenter}
      />
      <ScrollView
        contentContainerClassName="gap-4 px-4 pt-2"
        contentContainerStyle={{
          paddingBottom: roomBelow ? keyboardHeight + KEYBOARD_CLEARANCE : BOTTOM_PADDING,
        }}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => void refresh()}
              tintColor={palette.accent.DEFAULT}
              colors={[palette.accent.DEFAULT]}
              progressBackgroundColor={palette.surface.raised}
            />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
      {footer ? (
        // A native SafeAreaView measures its own insets, so it clears the Android navigation bar.
        <SafeAreaView edges={['bottom']} className="border-t border-line bg-surface">
          <View className="gap-2 px-4 pb-3 pt-3">{footer}</View>
        </SafeAreaView>
      ) : null}
    </View>
  );
}
