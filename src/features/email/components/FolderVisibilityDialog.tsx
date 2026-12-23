import { Eye, EyeOff } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Dialog } from '@/components/Dialog';
import { Text } from '@/components/Text';
import { SectionTitle } from '@/components/Typography';
import { INDENT } from '@/features/email/components/FolderPickerDialog';
import type { MailFolder } from '@/features/email/hooks/useMailFolders';
import { folderLabel } from '@/features/email/mailFormat';
import { palette } from '@/theme/palette';

interface FolderVisibilityDialogProps {
  folders: MailFolder[];
  onToggle: (folder: MailFolder) => void;
  onClose: () => void;
}

/** All folders with an eye: shown in the folder menu, or hidden from it. Postvak IN always shows. */
export function FolderVisibilityDialog({
  folders,
  onToggle,
  onClose,
}: FolderVisibilityDialogProps) {
  return (
    <Dialog onClose={onClose}>
      <View className="gap-1">
        <SectionTitle>Mappen tonen</SectionTitle>
      </View>
      <View>
        {folders.map((folder) => {
          const locked = folder.path === 'INBOX';
          const Icon = folder.hidden ? EyeOff : Eye;
          return (
            <Pressable
              key={folder.id}
              accessibilityRole="switch"
              accessibilityState={{ checked: !folder.hidden, disabled: locked }}
              disabled={locked}
              onPress={() => onToggle(folder)}
              className={`h-12 flex-row items-center justify-between active:bg-line ${locked ? 'opacity-50' : ''}`}
            >
              <Text
                className={folder.hidden ? 'text-ink-muted' : ''}
                style={{ marginLeft: folder.depth * INDENT }}
              >
                {folderLabel(folder.path)}
              </Text>
              <Icon
                size={18}
                color={folder.hidden ? palette.ink.subtle : palette.accent.DEFAULT}
                strokeWidth={1.5}
              />
            </Pressable>
          );
        })}
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={onClose}
        className="h-12 items-center justify-center rounded bg-accent"
      >
        <Text className="font-medium text-accent-fg">Klaar</Text>
      </Pressable>
    </Dialog>
  );
}
