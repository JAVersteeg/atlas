import { Pressable } from 'react-native';

import { Text } from '@/components/Text';

interface ButtonProps {
  label: string;
  onPress: () => void;
  /** `primary` is the gold fill, `quiet` gold text only, `danger` its red counterpart. */
  variant?: 'primary' | 'quiet' | 'danger';
  disabled?: boolean;
  className?: string;
}

const LABEL = {
  primary: 'text-accent-fg',
  quiet: 'text-accent-softFg',
  danger: 'text-danger-softFg',
};

/** A full-height text button; one gold `primary` per screen. */
export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  className = '',
}: ButtonProps) {
  const fill = variant === 'primary' ? 'bg-accent active:bg-accent-strong' : 'active:opacity-60';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`h-[46px] items-center justify-center rounded px-4 ${fill} ${disabled ? 'opacity-40' : ''} ${className}`}
    >
      <Text className={`font-medium ${LABEL[variant]}`}>{label}</Text>
    </Pressable>
  );
}
