/** How the owner's calendar colours read: grey fixed blocks, green sport, yellow Vitesse. */
export type CalendarKind = 'fixed' | 'appointment' | 'sport' | 'vitesse';

/**
 * The kind of an event from its colour. Matches on hue rather than Google's colour ids, so both
 * the event palette (Graphite, Basil, Banana…) and calendar colours land right. Anything that is
 * not grey, green or yellow counts as an appointment.
 */
export function calendarKind(color: string): CalendarKind {
  const match = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(color);
  if (!match) return 'appointment';
  const [r, g, b] = match.slice(1).map((part) => parseInt(part, 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const lightness = (max + min) / 2;
  const delta = max - min;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  if (saturation < 0.15 || lightness < 0.12) return 'fixed';

  let hue: number;
  if (max === r) hue = 60 * (((g - b) / delta + 6) % 6);
  else if (max === g) hue = 60 * ((b - r) / delta + 2);
  else hue = 60 * ((r - g) / delta + 4);

  if (hue >= 40 && hue < 70) return 'vitesse';
  if (hue >= 75 && hue < 170) return 'sport';
  return 'appointment';
}
