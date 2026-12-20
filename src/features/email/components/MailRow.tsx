import { Flag, Paperclip } from 'lucide-react-native';
import { memo } from 'react';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/Text';
import { Caption } from '@/components/Typography';
import type { MailListItem } from '@/features/email/hooks/useMailMessages';
import { FLAGGED, isUnread, mailDate, senderLabel } from '@/features/email/mailFormat';
import { palette } from '@/theme/palette';

interface MailRowProps {
  message: MailListItem;
  today: string;
  onOpen: (messageId: string) => void;
  onLongPress: (message: MailListItem) => void;
  /** The last row of its card has no divider under it. */
  isLast?: boolean;
}

/** One message in a list: sender, date, subject and the start of the text; unread in bold. */
export const MailRow = memo(function MailRow({
  message,
  today,
  onOpen,
  onLongPress,
  isLast = false,
}: MailRowProps) {
  const unread = isUnread(message.flags);
  const flagged = message.flags.includes(FLAGGED);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => onOpen(message.id)}
      onLongPress={() => onLongPress(message)}
      className={`gap-0.5 px-4 py-3 ${flagged ? 'bg-accent-soft active:bg-accent-softLine' : 'active:bg-surface-muted'} ${isLast ? '' : 'border-b border-line'}`}
    >
      <View className="flex-row items-center gap-2">
        {unread ? (
          <View accessibilityLabel="Ongelezen" className="h-2.5 w-2.5 rounded-full bg-accent" />
        ) : null}
        <Text
          className={`flex-1 text-base ${unread ? 'font-bold' : 'text-ink-muted'}`}
          numberOfLines={1}
        >
          {senderLabel(message.from_name, message.from_address)}
        </Text>
        {flagged ? <Flag size={14} color={palette.accent.DEFAULT} strokeWidth={2} /> : null}
        {message.has_attachments ? (
          <Paperclip size={14} color={palette.ink.subtle} strokeWidth={2} />
        ) : null}
        <Caption className="text-xs">{mailDate(message.sent_at, today)}</Caption>
      </View>
      <Text className={`text-sm ${unread ? 'font-semibold' : 'text-ink-muted'}`} numberOfLines={1}>
        {message.subject || '(geen onderwerp)'}
      </Text>
      {message.snippet ? (
        <Caption className="text-xs" numberOfLines={1}>
          {message.snippet}
        </Caption>
      ) : null}
    </Pressable>
  );
});
