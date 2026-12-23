import { Flag, Paperclip } from 'lucide-react-native';
import { memo } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import type { MailListItem } from '@/features/email/hooks/useMailMessages';
import { FLAGGED, isUnread, mailTime, senderLabel } from '@/features/email/mailFormat';
import { palette } from '@/theme/palette';

interface MailRowProps {
  message: MailListItem;
  /** Shown instead of the time, when the heading above does not name the day. */
  date?: string;
  onOpen: (messageId: string) => void;
  onLongPress: (message: MailListItem) => void;
}

/** One message in a list: sender and time or date, subject under it; unread brighter, with a diamond. */
export const MailRow = memo(function MailRow({ message, date, onOpen, onLongPress }: MailRowProps) {
  const unread = isUnread(message.flags);
  const tone = unread ? 'font-medium' : 'text-ink-muted';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => onOpen(message.id)}
      onLongPress={() => onLongPress(message)}
      className="active:bg-surface-muted"
    >
      <View className="mx-5 h-[60px] justify-center gap-0.5 border-b border-line">
        <View className="flex-row items-center gap-2">
          {unread ? (
            <View
              accessibilityLabel="Ongelezen"
              className="ml-px h-[6px] w-[6px] rotate-45 bg-accent"
            />
          ) : null}
          <Text className={`flex-1 ${tone}`} numberOfLines={1}>
            {senderLabel(message.from_name, message.from_address)}
          </Text>
          {message.has_attachments ? (
            <Paperclip size={13} color={palette.ink.subtle} strokeWidth={1.5} />
          ) : null}
          {message.flags.includes(FLAGGED) ? (
            <Flag size={13} color={palette.accent.DEFAULT} strokeWidth={1.5} />
          ) : null}
          <Text className="font-display text-sm text-ink-subtle">
            {date ?? mailTime(message.sent_at)}
          </Text>
        </View>
        <Text className={`text-sm ${unread ? '' : 'text-ink-subtle'}`} numberOfLines={1}>
          {message.subject || '(geen onderwerp)'}
        </Text>
      </View>
    </Pressable>
  );
});
