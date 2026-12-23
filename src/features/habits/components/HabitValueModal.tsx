import { useRef, useState } from 'react';
import { Pressable, TextInput, type TextInputInstance, View } from 'react-native';

import { Dialog } from '@/components/Dialog';
import { Text } from '@/components/Text';
import { Caption, SectionTitle } from '@/components/Typography';
import { formatValue, parseValue } from '@/features/habits/habitDays';
import { palette } from '@/theme/palette';

interface HabitValueModalProps {
  title: string;
  /** The day, e.g. "vr 27". */
  subtitle: string;
  unit: string | null;
  /** The stored value, or null for none. */
  initial: number | null;
  /** A number to store, or undefined to clear the day. */
  onSave: (value: number | undefined) => void;
  onClose: () => void;
}

/** A small dialog to enter, change or clear (save an empty field) a numeric habit's value for one day. */
export function HabitValueModal({
  title,
  subtitle,
  unit,
  initial,
  onSave,
  onClose,
}: HabitValueModalProps) {
  const input = useRef<TextInputInstance>(null);
  const [text, setText] = useState(initial === null ? '' : formatValue(initial));
  const value = parseValue(text);
  // Emptying the field and saving clears the day.
  const clears = text.trim() === '' && initial !== null;
  const canSave = value !== null || clears;
  const save = () => {
    if (value !== null) onSave(value);
    else if (clears) onSave(undefined);
  };

  return (
    <Dialog centered narrow onClose={onClose} onShow={() => input.current?.focus()}>
      <View>
        <SectionTitle>{title}</SectionTitle>
        <Caption>{subtitle}</Caption>
      </View>
      <View className="flex-row items-center gap-2">
        <TextInput
          ref={input}
          selectTextOnFocus
          keyboardType="decimal-pad"
          className="h-11 flex-1 rounded border border-line bg-surface px-3 font-sans text-base text-ink"
          value={text}
          onChangeText={setText}
          onSubmitEditing={save}
          placeholder="Waarde"
          placeholderTextColor={palette.ink.subtle}
        />
        {unit ? <Caption>{unit}</Caption> : null}
        <Pressable
          accessibilityRole="button"
          disabled={!canSave}
          onPress={save}
          className={`h-11 justify-center rounded bg-accent px-4 ${canSave ? '' : 'opacity-40'}`}
        >
          <Text className="font-semibold text-accent-fg">Opslaan</Text>
        </Pressable>
      </View>
    </Dialog>
  );
}
