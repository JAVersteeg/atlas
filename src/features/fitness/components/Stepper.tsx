import { Minus, Plus, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, TextInput, View, type KeyboardTypeOptions } from 'react-native';

import { SmallHeader } from '@/components/Typography';
import { stepValue } from '@/features/fitness/sets';
import { palette } from '@/theme/palette';

interface StepperProps {
  label: string;
  value: number;
  step: number;
  /** The lowest value the − button reaches. */
  min: number;
  format: (value: number) => string;
  /** Typed text to a value, or null while it isn't valid yet. */
  parse: (text: string) => number | null;
  keyboardType: KeyboardTypeOptions;
  onChange: (value: number) => void;
  /** Shown at the right end of the label row. */
  labelAction?: React.ReactNode;
}

interface StepButtonProps {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
}

function StepButton({ icon: Icon, label, onPress }: StepButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="h-14 w-16 items-center justify-center rounded border border-line bg-surface-raised active:bg-line"
    >
      <Icon size={26} color={palette.ink.DEFAULT} strokeWidth={1.75} />
    </Pressable>
  );
}

/** A labelled number with −/+ buttons that can also be typed, FitNotes-style. */
export function Stepper({
  label,
  value,
  step,
  min,
  format,
  parse,
  keyboardType,
  onChange,
  labelAction,
}: StepperProps) {
  // What the user is typing; null shows the value itself, so outside changes always come through.
  const [draft, setDraft] = useState<string | null>(null);
  const focused = draft !== null;
  const stepTo = (next: number) => {
    setDraft(null);
    onChange(next);
  };

  return (
    <View className="gap-6">
      <View className="flex-row items-end justify-between border-b border-line pb-1">
        <SmallHeader className="text-ink-muted">{label}</SmallHeader>
        {labelAction}
      </View>
      <View className="flex-row items-center justify-center gap-4">
        <StepButton
          icon={Minus}
          label={`${label} omlaag`}
          onPress={() => stepTo(Math.max(min, stepValue(value, step, -1)))}
        />
        <TextInput
          accessibilityLabel={label}
          value={draft ?? format(value)}
          keyboardType={keyboardType}
          selectTextOnFocus
          onFocus={() => setDraft(format(value))}
          onBlur={() => setDraft(null)}
          onChangeText={(next) => {
            setDraft(next);
            const parsed = parse(next);
            if (parsed !== null) onChange(parsed);
          }}
          className={`w-32 border-b-2 py-0 text-center font-metric text-5xl text-ink ${focused ? 'border-accent' : 'border-line'}`}
          style={{ fontVariant: ['tabular-nums'] }}
        />
        <StepButton
          icon={Plus}
          label={`${label} omhoog`}
          onPress={() => stepTo(stepValue(value, step, 1))}
        />
      </View>
    </View>
  );
}
