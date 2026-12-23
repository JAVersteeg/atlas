import { EyeOff, Mail } from 'lucide-react-native';
import { startTransition, useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable } from 'react-native';

import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { Caption } from '@/components/Typography';
import { FolderPickerDialog } from '@/features/email/components/FolderPickerDialog';
import { FolderVisibilityDialog } from '@/features/email/components/FolderVisibilityDialog';
import { MailList } from '@/features/email/components/MailList';
import { useMailFolders } from '@/features/email/hooks/useMailFolders';
import { syncMailNow } from '@/features/email/mailActions';
import { folderLabel } from '@/features/email/mailFormat';
import { syncSummary } from '@/features/email/mailSyncStatus';
import { showNotice } from '@/lib/notice';
import { palette } from '@/theme/palette';

type Dialog = 'pick' | 'manage' | null;

/** The mailbox: the messages of one folder, with the folder switched from the title. */
export function EmailScreen() {
  const { folders, unread, isLoading, error, setHidden, refreshUnread } = useMailFolders();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog>(null);
  const refreshList = useRef<(() => Promise<void>) | null>(null);
  // Pulling down fetches new mail from the server, then reloads the open folder and unread counts.
  // If the server can't be reached the lists still reload, from what the mirror already has.
  const refresh = useCallback(async () => {
    await syncMailNow();
    await Promise.all([refreshUnread(), refreshList.current?.()]);
  }, [refreshUnread]);
  // A folder stays open after it is hidden, until you switch away; Postvak IN never hides.
  const folder = folders.find((f) => f.id === selectedId) ?? folders.find((f) => !f.hidden);
  const summary = syncSummary(folders);
  const failed = folders.filter((f) => f.last_error);
  const hasErrors = failed.length > 0;
  const showSyncErrors = () =>
    showNotice({
      title: 'Synchronisatie mislukt',
      body: failed.map((f) => `${folderLabel(f.path)}: ${f.last_error}`).join('\n\n'),
    });

  return (
    <Screen
      title={folder ? folderLabel(folder.path) : 'E-mail'}
      aside={folder && unread[folder.id] ? `${unread[folder.id]} ongelezen` : undefined}
      onRefresh={refresh}
      onTitlePress={
        folder
          ? () => {
              void refreshUnread();
              setDialog('pick');
            }
          : undefined
      }
    >
      {error ? <Caption className="text-danger-softFg">{error}</Caption> : null}
      {summary ? (
        <Pressable
          accessibilityRole="button"
          onPress={showSyncErrors}
          disabled={!hasErrors}
          className="active:opacity-70"
        >
          <Caption className={hasErrors ? 'text-danger-softFg' : undefined}>{summary}</Caption>
        </Pressable>
      ) : null}
      {isLoading ? (
        <ActivityIndicator color={palette.accent.DEFAULT} className="py-10" />
      ) : folder === undefined ? (
        <EmptyState
          icon={Mail}
          title="Nog geen e-mail"
          body="Je mailbox verschijnt hier zodra de eerste synchronisatie klaar is."
        />
      ) : (
        <MailList key={folder.id} folderId={folder.id} folders={folders} refreshRef={refreshList} />
      )}
      {dialog === 'pick' ? (
        <FolderPickerDialog
          folders={folders.filter((f) => !f.hidden || f.id === folder?.id)}
          selectedId={folder?.id}
          unread={unread}
          onSelect={(picked) => {
            setDialog(null);
            // Close the menu first; the new folder's list renders after.
            startTransition(() => setSelectedId(picked.id));
          }}
          onClose={() => setDialog(null)}
          extra={{ label: 'Mappen verbergen…', icon: EyeOff, onPress: () => setDialog('manage') }}
        />
      ) : null}
      {dialog === 'manage' ? (
        <FolderVisibilityDialog
          folders={folders}
          onToggle={(toggled) => {
            void setHidden(toggled.id, !toggled.hidden).then((ok) => {
              if (!ok) showNotice({ title: 'Opslaan mislukt', body: 'Probeer het opnieuw.' });
            });
          }}
          onClose={() => setDialog('pick')}
        />
      ) : null}
    </Screen>
  );
}
