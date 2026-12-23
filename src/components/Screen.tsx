import { type RefObject, useState } from 'react';
import { RefreshControl, ScrollView, type ScrollViewInstance, View } from 'react-native';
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
  /** A quiet note at the right end of the header. */
  aside?: string;
  /** Pinned under the scrolling content, e.g. a save button. */
  footer?: React.ReactNode;
  /** Scroll room under the content as tall as the keyboard, so the last line can rise above it. */
  roomBelow?: boolean;
  /**
   * The content reaches down to the bottom of the page, so its last part can take taps there. It
   * brings its own room under the last line; only the keyboard's height is added.
   */
  fill?: boolean;
  /** The scrolling content, e.g. to bring a form at its top back into view. */
  scrollRef?: RefObject<ScrollViewInstance | null>;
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
  aside,
  footer,
  roomBelow,
  fill,
  scrollRef,
  onRefresh,
  children,
}: ScreenProps) {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const keyboardHeight = useKeyboardHeight();
  const room = roomBelow ? keyboardHeight + KEYBOARD_CLEARANCE : BOTTOM_PADDING;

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
        aside={aside}
        center={headerCenter}
      />
      <ScrollView
        ref={scrollRef}
        contentContainerClassName="gap-4 px-5 pt-1"
        contentContainerStyle={{
          flexGrow: fill ? 1 : undefined,
          paddingBottom: fill ? keyboardHeight : room,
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
          <View className="gap-2 px-5 pb-3 pt-3">{footer}</View>
        </SafeAreaView>
      ) : null}
    </View>
  );
}
