import { Pressable, View } from 'react-native';

import { Dialog } from '@/components/Dialog';
import { Text } from '@/components/Text';
import { Caption, SectionTitle } from '@/components/Typography';

interface UnsavedDialogProps {
  isNew: boolean;
  onSave: () => void;
  onDiscard: () => void;
  onClose: () => void;
}

/** Asked when leaving a todo with unsaved changes: save, discard, or keep editing. */
export function UnsavedDialog({ isNew, onSave, onDiscard, onClose }: UnsavedDialogProps) {
  return (
    <Dialog centered onClose={onClose}>
      <View className="gap-1.5">
        <SectionTitle>{isNew ? 'Todo opslaan?' : 'Wijzigingen opslaan?'}</SectionTitle>
        <Caption>
          {isNew
            ? 'Je bent deze todo aan het invullen. Weggooien wist wat je hebt ingevuld.'
            : 'Weggooien zet de todo terug zoals hij was.'}
        </Caption>
      </View>
      <View className="flex-row items-center justify-between">
        <Pressable accessibilityRole="button" onPress={onDiscard} className="h-11 justify-center">
          <Text className="text-danger-softFg">Weggooien</Text>
        </Pressable>
        <View className="flex-row gap-2">
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            className="h-11 justify-center rounded px-4"
          >
            <Text className="text-ink-muted">Annuleren</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={onSave}
            className="h-11 justify-center rounded bg-accent px-4"
          >
            <Text className="font-semibold text-accent-fg">Opslaan</Text>
          </Pressable>
        </View>
      </View>
    </Dialog>
  );
}
