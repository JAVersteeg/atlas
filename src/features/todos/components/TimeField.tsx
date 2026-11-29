import { Minus, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { SmallHeader } from '@/components/Typography';
import { normalizeTime, stepTime } from '@/features/todos/todoForm';
import { palette } from '@/theme/palette';

const STEP_MINUTES = 15;

interface TimeFieldProps {
  label: string;
  /** `HH:mm`. */
  value: string;
  onChange: (time: string) => void;
}

interface StepButtonProps {
  label: string;
  onPress: () => void;
  children: React.ReactNode;
}

function StepButton({ label, onPress, children }: StepButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded border border-line bg-surface-raised active:bg-line"
    >
      {children}
    </Pressable>
  );
}

/** A time of day: type it (`9:30`, `0930`) or move it in quarters of an hour. */
export function TimeField({ label, value, onChange }: TimeFieldProps) {
  // What the user is typing; null shows the value itself, so the buttons always come through.
  const [draft, setDraft] = useState<string | null>(null);
  const stepBy = (minutes: number) => {
    setDraft(null);
    onChange(stepTime(value, minutes));
  };

  return (
    <View className="gap-2">
      <SmallHeader className="text-ink-muted">{label}</SmallHeader>
      <View className="flex-row items-center gap-3">
        <StepButton label="Een kwartier eerder" onPress={() => stepBy(-STEP_MINUTES)}>
          <Minus size={22} color={palette.ink.DEFAULT} strokeWidth={2} />
        </StepButton>
        <TextInput
          accessibilityLabel={label}
          value={draft ?? value}
          keyboardType="numbers-and-punctuation"
          maxLength={5}
          selectTextOnFocus
          onFocus={() => setDraft(value)}
          onBlur={() => setDraft(null)}
          onChangeText={(text) => {
            setDraft(text);
            const time = normalizeTime(text);
            if (time) onChange(time);
          }}
          className={`w-28 border-b-2 py-0 text-center font-metric text-3xl text-ink ${draft === null ? 'border-line' : 'border-accent'}`}
          style={{ fontVariant: ['tabular-nums'] }}
        />
        <StepButton label="Een kwartier later" onPress={() => stepBy(STEP_MINUTES)}>
          <Plus size={22} color={palette.ink.DEFAULT} strokeWidth={2} />
        </StepButton>
      </View>
    </View>
  );
}
