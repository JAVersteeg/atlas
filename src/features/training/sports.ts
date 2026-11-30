import type { Sport } from '@/types/database';

export const SPORTS: { value: Sport; label: string }[] = [
  { value: 'kracht', label: 'Kracht' },
  { value: 'hardlopen', label: 'Hardlopen' },
  { value: 'fietsen', label: 'Fietsen' },
  { value: 'zwemmen', label: 'Zwemmen' },
  { value: 'wandelen', label: 'Wandelen' },
  { value: 'overig', label: 'Overig' },
];

const KEYWORDS: [Sport, RegExp][] = [
  ['hardlopen', /hardloop|hardlopen|\brun|loop|interval|tempo/i],
  ['fietsen', /fiets|wielren|\bride|mtb|zwift/i],
  ['zwemmen', /zwem|swim/i],
  ['wandelen', /wandel|hike|\bwalk/i],
  ['kracht', /gym|kracht|fitness|push|pull|legs|benen|bovenlichaam|full ?body/i],
];

/** A best guess of the sport behind a calendar event's title. */
export function sportFromTitle(title: string): Sport {
  return KEYWORDS.find(([, pattern]) => pattern.test(title))?.[0] ?? 'overig';
}

export function sportLabel(sport: Sport): string {
  return SPORTS.find((s) => s.value === sport)?.label ?? 'Overig';
}
