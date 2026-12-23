import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Mail } from 'lucide-react-native';
import { memo, type RefObject, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { EmptyState } from '@/components/EmptyState';
import { SectionHeader } from '@/components/SectionHeader';
import { Text } from '@/components/Text';
import { Caption } from '@/components/Typography';
import { MailActionBar } from '@/features/email/components/MailActionBar';
import { MailRow } from '@/features/email/components/MailRow';
import { MailSwipeRow } from '@/features/email/components/MailSwipeRow';
import type { MailFolder } from '@/features/email/hooks/useMailFolders';
import { useMailMessages } from '@/features/email/hooks/useMailMessages';
import { groupMailByPeriod, mailDate } from '@/features/email/mailFormat';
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
  const groups = useMemo(() => groupMailByPeriod(messages, today), [messages, today]);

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
      {/* Rows run edge to edge, so a swiped one slides off the screen. */}
      <View className="-mx-5">
        {groups.map((group) => (
          <View key={group.period}>
            <SectionHeader title={group.period} className="mx-5" />
            {group.messages.map((message) => {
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
                        date={
                          group.period === 'Ouder' ? mailDate(message.sent_at, today) : undefined
                        }
                        onOpen={(messageId) => navigation.navigate('EmailMessage', { messageId })}
                        onLongPress={(item) => setSelectedId(item.id)}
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
                      />
                    </Animated.View>
                  ) : null}
                </View>
              );
            })}
          </View>
        ))}
      </View>
      {hasMore ? (
        <Pressable
          accessibilityRole="button"
          disabled={isLoadingMore}
          onPress={() => void loadMore()}
          className="h-12 items-center justify-center active:opacity-60"
        >
          {isLoadingMore ? (
            <ActivityIndicator color={palette.accent.DEFAULT} />
          ) : (
            <Text className="text-accent-softFg">Oudere berichten laden</Text>
          )}
        </Pressable>
      ) : null}
    </>
  );
});
