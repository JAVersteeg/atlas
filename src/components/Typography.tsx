import { Text, type TextProps, withSize } from '@/components/Text';

type Props = TextProps & { children: React.ReactNode };

/** The title at the top of a screen. */
export function ScreenTitle({ className, children, ...rest }: Props) {
  return (
    <Text className={`font-display ${withSize('text-2xl', className)}`} {...rest}>
      {children}
    </Text>
  );
}

/** The title of a dialog, or of the one thing a screen is about. */
export function SectionTitle({ className, children, ...rest }: Props) {
  return (
    <Text className={`font-display ${withSize('text-xl', className)}`} {...rest}>
      {children}
    </Text>
  );
}

/** A small heading dividing a screen, or naming a field. Set apart by its face, not by weight. */
export function SmallHeader({ className, children, ...rest }: Props) {
  return (
    <Text className={`font-display ${withSize('text-base', className)}`} {...rest}>
      {children}
    </Text>
  );
}

/** Secondary text: captions, explanations, empty states. */
export function Caption({ className = '', children, ...rest }: Props) {
  const colour = /\btext-(ink|accent|danger|success|warning)/.test(className)
    ? ''
    : 'text-ink-muted';
  return (
    <Text className={`${colour} ${withSize('text-sm', className)}`.trim()} {...rest}>
      {children}
    </Text>
  );
}

/** A number to read or compare: a weight, a time, a day. Size and colour are the caller's. */
export function Metric({ className, children, ...rest }: Props) {
  return (
    <Text className={`font-display ${className ?? ''}`} {...rest}>
      {children}
    </Text>
  );
}
