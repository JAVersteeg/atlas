import { Minus, Plus, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, TextInput, View, type KeyboardTypeOptions } from 'react-native';

import { Text } from '@/components/Text';
import { SmallHeader } from '@/components/Typography';
import { stepValue } from '@/features/fitness/sets';
import { palette } from '@/theme/palette';

interface StepperProps {
  label: string;
  /** Shown small behind the number. */
  unit?: string;
  /** A quiet note at the right end of the label row. */
  aside?: string;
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
      className="h-14 w-16 items-center justify-center rounded active:bg-surface-raised"
    >
      <Icon size={22} color={palette.accent.DEFAULT} strokeWidth={1.5} />
    </Pressable>
  );
}

/** A labelled number with −/+ buttons that can also be typed, FitNotes-style. */
export function Stepper({
  label,
  unit,
  aside,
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
    <View className="gap-1">
      <View className="flex-row items-baseline justify-between">
        <SmallHeader>{label}</SmallHeader>
        {aside ? <Text className="text-xs text-ink-subtle">{aside}</Text> : null}
        {labelAction}
      </View>
      <View className="-mx-5 flex-row items-center justify-between">
        <StepButton
          icon={Minus}
          label={`${label} omlaag`}
          onPress={() => stepTo(Math.max(min, stepValue(value, step, -1)))}
        />
        <View className="flex-row items-baseline gap-1.5">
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
            className={`min-w-12 border-b p-0 text-center font-display text-5xl text-ink ${focused ? 'border-accent' : 'border-transparent'}`}
          />
          {unit ? <Text className="text-[14px] text-ink-subtle">{unit}</Text> : null}
        </View>
        <StepButton
          icon={Plus}
          label={`${label} omhoog`}
          onPress={() => stepTo(stepValue(value, step, 1))}
        />
      </View>
    </View>
  );
}
