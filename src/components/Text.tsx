import { Text as NativeText, type TextProps as NativeTextProps } from 'react-native';

export interface TextProps extends NativeTextProps {
  className?: string;
}

// Defaults are added only when the caller sets none: two competing classes for one property
// resolve by stylesheet order, not by their order in the string.
const HAS_FAMILY = /\bfont-(sans|display)\b/;
const HAS_WEIGHT = /\bfont-(thin|extralight|light|normal|medium|semibold|bold|extrabold|black)\b/;
const HAS_SIZE = /\btext-(2xs|xs|sm|base|lg|xl|\d?xl|\[[\d.]+(px|rem)\])/;
const HAS_COLOUR =
  /\btext-(accent|surface|line|ink|success|warning|danger|garmin|calendar|white|black|transparent)\b/;

/** The app's text: Jost at 15 in ink unless the className says otherwise. */
export function Text({ className = '', ...rest }: TextProps) {
  const defaults = [
    HAS_FAMILY.test(className) ? '' : 'font-sans',
    HAS_WEIGHT.test(className) ? '' : 'font-normal',
    HAS_SIZE.test(className) ? '' : 'text-base',
    HAS_COLOUR.test(className) ? '' : 'text-ink',
  ]
    .filter(Boolean)
    .join(' ');
  return <NativeText className={`${defaults} ${className}`.trim()} {...rest} />;
}

/** `className` with `size` in front, unless it already names a size. */
export function withSize(size: string, className = ''): string {
  return HAS_SIZE.test(className) ? className : `${size} ${className}`.trim();
}
