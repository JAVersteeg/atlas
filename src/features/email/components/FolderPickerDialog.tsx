import { AlertTriangle, Check, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Dialog } from '@/components/Dialog';
import { Text } from '@/components/Text';
import { Caption, SectionTitle } from '@/components/Typography';
import type { MailFolder } from '@/features/email/hooks/useMailFolders';
import { folderLabel } from '@/features/email/mailFormat';
import { folderSyncState } from '@/features/email/mailSyncStatus';
import { palette } from '@/theme/palette';

/** How far a subfolder is indented per level, in dp. */
export const INDENT = 20;

interface FolderPickerDialogProps {
  title?: string;
  /** A line under the title, e.g. the subject of the message being moved. */
  subtitle?: string;
  folders: MailFolder[];
  /** The folder to mark with a check. */
  selectedId?: string;
  /** Unread messages per folder id, shown next to every folder but the selected one. */
  unread?: Record<string, number>;
  onSelect: (folder: MailFolder) => void;
  onClose: () => void;
  /** Adds a row under the list, e.g. to manage which folders show. */
  extra?: { label: string; icon: LucideIcon; onPress: () => void };
}

/** A dialog listing the mail folders, to switch to one or to move a message into one. */
export function FolderPickerDialog({
  title,
  subtitle,
  folders,
  selectedId,
  unread,
  onSelect,
  onClose,
  extra,
}: FolderPickerDialogProps) {
  return (
    <Dialog onClose={onClose}>
      {title || subtitle ? (
        <View className="gap-1">
          {title ? <SectionTitle>{title}</SectionTitle> : null}
          {subtitle ? <Caption numberOfLines={1}>{subtitle}</Caption> : null}
        </View>
      ) : null}
      <View>
        {folders.map((folder) => (
          <Pressable
            key={folder.id}
            accessibilityRole="button"
            accessibilityState={{ selected: folder.id === selectedId }}
            onPress={() => onSelect(folder)}
            className="-mx-5 h-12 flex-row items-center justify-between px-5 active:bg-line"
          >
            <Text
              className={folder.id === selectedId ? 'font-semibold text-accent-softFg' : ''}
              style={{ marginLeft: folder.depth * INDENT }}
            >
              {folderLabel(folder.path)}
            </Text>
            <View className="flex-row items-center gap-3">
              {folderSyncState(folder) === 'error' ? (
                <AlertTriangle size={18} color={palette.danger.softFg} strokeWidth={2} />
              ) : folderSyncState(folder) === 'backfilling' ? (
                <Caption>laden…</Caption>
              ) : null}
              {folder.id === selectedId ? (
                <Check size={20} color={palette.accent.DEFAULT} strokeWidth={2.5} />
              ) : unread?.[folder.id] ? (
                <Text className="font-semibold text-accent-softFg">{unread[folder.id]}</Text>
              ) : null}
            </View>
          </Pressable>
        ))}
        {extra ? (
          <Pressable
            accessibilityRole="button"
            onPress={extra.onPress}
            className="-mx-5 mt-1 h-12 flex-row items-center gap-3 border-t border-line px-5 active:bg-line"
          >
            <extra.icon size={20} color={palette.ink.muted} strokeWidth={2} />
            <Text className="text-ink-muted">{extra.label}</Text>
          </Pressable>
        ) : null}
      </View>
    </Dialog>
  );
}
