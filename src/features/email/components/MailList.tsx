import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Mail } from 'lucide-react-native';
import { memo, type RefObject, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { EmptyState } from '@/components/EmptyState';
import { SectionCard } from '@/components/SectionCard';
import { Text } from '@/components/Text';
import { Caption } from '@/components/Typography';
import { MailActionBar } from '@/features/email/components/MailActionBar';
import { MailRow } from '@/features/email/components/MailRow';
import { MailSwipeRow } from '@/features/email/components/MailSwipeRow';
import type { MailFolder } from '@/features/email/hooks/useMailFolders';
import { useMailMessages } from '@/features/email/hooks/useMailMessages';
import { useToday } from '@/hooks/useToday';
import type { RootStackParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

interface MailListProps {
  folderId: string;
  folders: MailFolder[];
  /** Filled with a function that reloads the list, for the screen's pull-to-refresh. */
  refreshRef: RefObject<(() => Promise<void>) | null>;
}

/**
 * The messages of one folder, newest first. Mount it with `key={folderId}`. Memoised, so opening the
 * folder menu above it does not re-render every row.
 */
export const MailList = memo(function MailList({ folderId, folders, refreshRef }: MailListProps) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const today = useToday();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { messages, hasMore, isLoading, isLoadingMore, error, loadMore, perform, refresh } =
    useMailMessages(folderId);

  useEffect(() => {
    refreshRef.current = refresh;
    return () => {
      refreshRef.current = null;
    };
  }, [refresh, refreshRef]);

  const inArchive = folders.find((f) => f.id === folderId)?.path === 'Archive';

  if (isLoading) return <ActivityIndicator color={palette.accent.DEFAULT} className="py-10" />;
  if (error && messages.length === 0) {
    return <Caption className="text-danger-softFg">{error}</Caption>;
  }
  if (messages.length === 0) {
    return (
      <EmptyState
        icon={Mail}
        title="Geen berichten"
        body="Deze map is leeg, of wordt nog gesynchroniseerd."
      />
    );
  }

  return (
    <>
      {error ? <Caption className="text-danger-softFg">{error}</Caption> : null}
      <SectionCard padding="" className="overflow-hidden">
        {messages.map((message, index) => {
          const isLast = index === messages.length - 1;
          const isSelected = message.id === selectedId;
          return (
            <View key={message.id}>
              {/* The row stays in place, hidden, so the action bar over it has exactly its height. */}
              <View
                className={isSelected ? 'opacity-0' : ''}
                pointerEvents={isSelected ? 'none' : 'auto'}
                accessibilityElementsHidden={isSelected}
                importantForAccessibility={isSelected ? 'no-hide-descendants' : 'auto'}
              >
                <MailSwipeRow
                  onDelete={() => void perform(message, { action: 'delete' })}
                  onArchive={
                    inArchive ? undefined : () => void perform(message, { action: 'archive' })
                  }
                >
                  <MailRow
                    message={message}
                    today={today}
                    onOpen={(messageId) => navigation.navigate('EmailMessage', { messageId })}
                    onLongPress={(item) => setSelectedId(item.id)}
                    isLast={isLast}
                  />
                </MailSwipeRow>
              </View>
              {isSelected ? (
                <Animated.View
                  entering={FadeIn.duration(160)}
                  exiting={FadeOut.duration(150)}
                  className="absolute inset-0"
                >
                  <MailActionBar
                    message={message}
                    folderId={folderId}
                    folders={folders}
                    onClose={() => setSelectedId(null)}
                    onAction={perform}
                    isLast={isLast}
                  />
                </Animated.View>
              ) : null}
            </View>
          );
        })}
      </SectionCard>
      {hasMore ? (
        <Pressable
          accessibilityRole="button"
          disabled={isLoadingMore}
          onPress={() => void loadMore()}
          className="h-12 items-center justify-center rounded border border-line bg-surface-muted"
        >
          {isLoadingMore ? (
            <ActivityIndicator color={palette.accent.DEFAULT} />
          ) : (
            <Text className="text-ink-muted">Oudere berichten laden</Text>
          )}
        </Pressable>
      ) : null}
    </>
  );
});
