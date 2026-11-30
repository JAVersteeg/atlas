import { describe, expect, it } from 'vitest';

import { calendarKind } from '@/features/calendar/calendarKind';

describe('calendarKind', () => {
  it.each([
    ['#e1e1e1', 'fixed'], // Graphite, event palette
    ['#616161', 'fixed'], // Graphite, current UI
    ['#000000', 'fixed'],
    ['#51b749', 'sport'], // Basil
    ['#0b8043', 'sport'],
    ['#fbd75b', 'vitesse'], // Banana
    ['#f6bf26', 'vitesse'],
    ['#dbadff', 'appointment'], // Grape
    ['#8e24aa', 'appointment'],
    ['#a4bdfc', 'appointment'], // Lavender
    ['#ffb878', 'appointment'], // Tangerine
    ['not a colour', 'appointment'],
  ])('%s is %s', (color, kind) => {
    expect(calendarKind(color)).toBe(kind);
  });
});
