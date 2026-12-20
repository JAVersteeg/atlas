import { Pressable, View } from 'react-native';

import { Dialog } from '@/components/Dialog';
import { Text } from '@/components/Text';
import { Caption, SectionTitle } from '@/components/Typography';

interface ConfirmDialogProps {
  title: string;
  body?: string;
  /** The destructive action's label, e.g. "Verwijderen". */
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}

/** A centred yes/no question before a destructive action. */
export function ConfirmDialog({
  title,
  body,
  confirmLabel,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <Dialog centered onClose={onClose}>
      <View className="gap-1.5">
        <SectionTitle>{title}</SectionTitle>
        {body ? <Caption>{body}</Caption> : null}
      </View>
      <View className="flex-row justify-end gap-2">
        <Pressable
          accessibilityRole="button"
          onPress={onClose}
          className="h-11 justify-center rounded px-4"
        >
          <Text className="text-ink-muted">Annuleren</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onConfirm}
          className="h-11 justify-center rounded border border-danger-line bg-danger-soft px-4"
        >
          <Text className="font-semibold text-danger-softFg">{confirmLabel}</Text>
        </Pressable>
      </View>
    </Dialog>
  );
}
