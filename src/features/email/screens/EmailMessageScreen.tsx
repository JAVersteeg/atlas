import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Archive, Flag, FolderInput, MailOpen, Star, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { DropdownMenu } from '@/components/DropdownMenu';
import { HeaderButton } from '@/components/HeaderButton';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { Caption, SectionTitle } from '@/components/Typography';
import { FolderPickerDialog } from '@/features/email/components/FolderPickerDialog';
import { useMailFolders } from '@/features/email/hooks/useMailFolders';
import { type MailMessage, useMailMessage } from '@/features/email/hooks/useMailMessage';
import { useMessageActions } from '@/features/email/hooks/useMessageActions';
import { useSenderVip } from '@/features/email/hooks/useSenderVip';
import {
  addressLabel,
  bodyText,
  FLAGGED,
  fullDate,
  senderLabel,
} from '@/features/email/mailFormat';
import { showNotice } from '@/lib/notice';
import type { RootStackParamList } from '@/navigation/types';
import { palette } from '@/theme/palette';

type EmailMessageScreenProps = NativeStackScreenProps<RootStackParamList, 'EmailMessage'>;

// A longer body would make the screen heavy; the rest stays in the mailbox.
const MAX_CHARS = 30_000;

/** One message as plain text, with its sender, recipients and date, and what you can do with it. */
export function EmailMessageScreen({ navigation, route }: EmailMessageScreenProps) {
  const { message, isLoading, error, setFlags } = useMailMessage(route.params.messageId);
  const { folders } = useMailFolders();
  const [isMoving, setIsMoving] = useState(false);
  const actions = useMessageActions({ message, setFlags, onLeave: navigation.goBack });
  const vip = useSenderVip(message?.from_address ?? null);

  const flagged = message?.flags.includes(FLAGGED) ?? false;
  const inArchive = folders.find((f) => f.id === message?.folder_id)?.path === 'Archive';
  const targets = folders.filter((f) => f.id !== message?.folder_id);

  return (
    <Screen
      title="E-mail"
      onBack={navigation.goBack}
      actions={
        message ? (
          <>
            {inArchive ? null : (
              <HeaderButton icon={Archive} label="Archiveren" onPress={actions.archive} />
            )}
            <HeaderButton
              icon={Trash2}
              label="Verwijderen"
              color={palette.danger.DEFAULT}
              onPress={actions.remove}
            />
            <DropdownMenu
              items={[
                {
                  label: flagged ? 'Markering weghalen' : 'Markeren',
                  icon: Flag,
                  onPress: actions.toggleFlag,
                },
                { label: 'Ongelezen markeren', icon: MailOpen, onPress: actions.markUnread },
                ...(message.from_address
                  ? [
                      {
                        label: vip.isVip ? 'VIP-markering weghalen' : 'Afzender als VIP markeren',
                        icon: Star,
                        onPress: () =>
                          void vip.toggle().then((ok) => {
                            if (!ok)
                              showNotice({
                                title: 'Opslaan mislukt',
                                body: 'Probeer het opnieuw.',
                              });
                          }),
                      },
                    ]
                  : []),
                { label: 'Verplaatsen naar…', icon: FolderInput, onPress: () => setIsMoving(true) },
              ]}
            />
          </>
        ) : undefined
      }
    >
      {isLoading ? (
        <ActivityIndicator color={palette.accent.DEFAULT} className="py-10" />
      ) : error ? (
        <Caption className="text-danger-softFg">{error}</Caption>
      ) : message === null ? (
        <Caption>Dit bericht bestaat niet meer.</Caption>
      ) : (
        <MessageBody message={message} flagged={flagged} isVip={vip.isVip} />
      )}
      {isMoving ? (
        <FolderPickerDialog
          title="Verplaatsen naar"
          folders={targets}
          onSelect={(folder) => {
            setIsMoving(false);
            actions.moveTo(folder.id);
          }}
          onClose={() => setIsMoving(false)}
        />
      ) : null}
    </Screen>
  );
}

interface MessageBodyProps {
  message: MailMessage;
  flagged: boolean;
  isVip: boolean;
}

function MessageBody({ message, flagged, isVip }: MessageBodyProps) {
  const body = bodyText(message.body_text, message.body_html);
  const clipped = body.length > MAX_CHARS;
  return (
    <>
      <SectionTitle selectable className="text-[20px] leading-[26px]">
        {message.subject || '(geen onderwerp)'}
      </SectionTitle>
      <View className="flex-row items-center gap-3 border-b border-line pb-4">
        <View className="flex-1 gap-0.5">
          <Text selectable>{senderLabel(message.from_name, message.from_address)}</Text>
          {message.from_name && message.from_address ? (
            <Caption selectable className="text-xs text-ink-subtle">
              {message.from_address}
            </Caption>
          ) : null}
          {message.to_addrs.length > 0 ? (
            <Caption selectable className="text-xs text-ink-subtle">
              Aan: {message.to_addrs.map(addressLabel).join(', ')}
            </Caption>
          ) : null}
          {message.cc_addrs.length > 0 ? (
            <Caption selectable className="text-xs text-ink-subtle">
              Cc: {message.cc_addrs.map(addressLabel).join(', ')}
            </Caption>
          ) : null}
          <Caption className="text-xs text-ink-subtle">{fullDate(message.sent_at)}</Caption>
          {isVip ? (
            <Caption className="text-xs">VIP-afzender: nieuwe mail wordt gemeld.</Caption>
          ) : null}
          {message.has_attachments ? (
            <Caption className="text-xs">Bevat bijlagen, die Atlas niet toont.</Caption>
          ) : null}
        </View>
        {flagged ? (
          <View accessibilityLabel="Gemarkeerd">
            <Flag size={17} color={palette.accent.DEFAULT} strokeWidth={1.5} />
          </View>
        ) : null}
      </View>
      <View>
        {body ? (
          <Text selectable className="text-lg leading-[25px]">
            {clipped ? body.slice(0, MAX_CHARS) : body}
          </Text>
        ) : (
          <Caption>Dit bericht heeft geen tekst.</Caption>
        )}
        {clipped ? <Caption className="pt-3">Bericht ingekort.</Caption> : null}
      </View>
    </>
  );
}
