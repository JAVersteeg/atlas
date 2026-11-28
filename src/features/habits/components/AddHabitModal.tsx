import { useRef, useState } from 'react';
import { Pressable, TextInput, type TextInputInstance, View } from 'react-native';

import { Dialog } from '@/components/Dialog';
import { Text } from '@/components/Text';
import { SectionTitle } from '@/components/Typography';
import { palette } from '@/theme/palette';

interface AddHabitModalProps {
  /** Resolves to true once the habit is stored. */
  onAdd: (name: string) => Promise<boolean>;
  onClose: () => void;
}

/** A small dialog with a name field to add a habit. */
export function AddHabitModal({ onAdd, onClose }: AddHabitModalProps) {
  const input = useRef<TextInputInstance>(null);
  const [name, setName] = useState('');
  const canAdd = name.trim().length > 0;

  async function submit() {
    if (canAdd && (await onAdd(name))) onClose();
  }

  return (
    <Dialog onClose={onClose} onShow={() => input.current?.focus()}>
      <SectionTitle>Nieuwe gewoonte</SectionTitle>
      <TextInput
        ref={input}
        className="h-11 rounded border border-line bg-surface px-3 font-sans text-base text-ink"
        placeholder="Naam"
        placeholderTextColor={palette.ink.subtle}
        value={name}
        onChangeText={setName}
        onSubmitEditing={submit}
        returnKeyType="done"
      />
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
          disabled={!canAdd}
          onPress={submit}
          className={`h-11 justify-center rounded bg-accent px-4 ${canAdd ? '' : 'opacity-40'}`}
        >
          <Text className="font-semibold text-accent-fg">Toevoegen</Text>
        </Pressable>
      </View>
    </Dialog>
  );
}
