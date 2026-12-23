import {
  Archive,
  Flag,
  FolderInput,
  type LucideIcon,
  Mail,
  MailOpen,
  Trash2,
  X,
} from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { ZoomIn } from 'react-native-reanimated';

import { FolderPickerDialog } from '@/features/email/components/FolderPickerDialog';
import type { MailFolder } from '@/features/email/hooks/useMailFolders';
import type { MailListItem } from '@/features/email/hooks/useMailMessages';
import { FLAGGED, isUnread } from '@/features/email/mailFormat';
import type { MailAction } from '@/features/email/mailFlags';
import { palette } from '@/theme/palette';

interface MailActionBarProps {
  message: MailListItem;
  /** The folder the list shows, so it can offer "archive" and leave it out of "move". */
  folderId: string;
  folders: MailFolder[];
  onClose: () => void;
  /** Does the action; the bar is closed right after, the list shows the result at once. */
  onAction: (message: MailListItem, change: MailAction) => void;
}

/** Takes the place of a message's row after a long press: one icon button per action. */
export function MailActionBar({
  message,
  folderId,
  folders,
  onClose,
  onAction,
}: MailActionBarProps) {
  const [isPicking, setIsPicking] = useState(false);

  const unread = isUnread(message.flags);
  const flagged = message.flags.includes(FLAGGED);
  const inArchive = folders.find((f) => f.id === folderId)?.path === 'Archive';

  function act(change: MailAction) {
    onClose();
    onAction(message, change);
  }

  return (
    // Fills the row it covers, so the list does not change height.
    <View className="flex-1 border-b border-line bg-surface-raised">
      <View className="flex-1 flex-row items-center justify-around px-2">
        <ActionButton label="Sluiten" icon={X} color={palette.ink.muted} onPress={onClose} />
        <ActionButton
          label={flagged ? 'Markering weghalen' : 'Markeren'}
          icon={Flag}
          color={flagged ? palette.accent.DEFAULT : palette.ink.DEFAULT}
          onPress={() => act({ action: flagged ? 'unflag' : 'flag' })}
        />
        <ActionButton
          label={unread ? 'Markeren als gelezen' : 'Ongelezen markeren'}
          icon={unread ? MailOpen : Mail}
          showDot={!unread}
          onPress={() => act({ action: unread ? 'mark_read' : 'mark_unread' })}
        />
        {inArchive ? null : (
          <ActionButton
            label="Archiveren"
            icon={Archive}
            onPress={() => act({ action: 'archive' })}
          />
        )}
        <ActionButton
          label="Verplaatsen naar"
          icon={FolderInput}
          onPress={() => setIsPicking(true)}
        />
        <ActionButton
          label="Verwijderen"
          icon={Trash2}
          color={palette.danger.DEFAULT}
          onPress={() => act({ action: 'delete' })}
        />
      </View>
      {isPicking ? (
        <FolderPickerDialog
          title="Verplaatsen naar"
          subtitle={message.subject || '(geen onderwerp)'}
          folders={folders.filter((f) => f.id !== folderId)}
          onSelect={(folder) => {
            setIsPicking(false);
            act({ action: 'move', folderId: folder.id });
          }}
          onClose={() => setIsPicking(false)}
        />
      ) : null}
    </View>
  );
}

interface ActionButtonProps {
  label: string;
  icon: LucideIcon;
  color?: string;
  /** An accent dot in the icon's top-right corner. */
  showDot?: boolean;
  onPress: () => void;
}

function ActionButton({
  label,
  icon: Icon,
  color = palette.ink.DEFAULT,
  showDot = false,
  onPress,
}: ActionButtonProps) {
  return (
    // All icons grow in together, without overshooting.
    <Animated.View entering={ZoomIn.duration(180)}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={onPress}
        className="h-12 w-12 items-center justify-center rounded active:bg-line"
      >
        <Icon size={20} color={color} strokeWidth={1.5} />
        {showDot ? (
          <View className="absolute right-[10px] top-[11px] h-[7px] w-[7px] rotate-45 bg-accent" />
        ) : null}
      </Pressable>
    </Animated.View>
  );
}
