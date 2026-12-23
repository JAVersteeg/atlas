/**
 * Type for notes, shared by the read view and the editor so a line sits in the same place in both.
 * No fixed line heights: in an Android input they measure differently from how the text lays out.
 */
export const NOTE_TEXT_CLASS = 'font-geo text-[1.125rem] font-normal';

/** Headings are bold and larger than the note text, a step per level. */
export const NOTE_HEADING_CLASS = {
  1: 'font-geo text-[1.75rem] font-bold',
  2: 'font-geo text-[1.375rem] font-bold',
  3: 'font-geo text-[1.25rem] font-bold',
} as const;

/** Space above a heading that isn't the first line. */
export const NOTE_HEADING_SPACE = { 1: 'mt-3', 2: 'mt-2', 3: 'mt-1' } as const;

/** Space under a heading: only the biggest one gets as much as it has above. */
export const NOTE_HEADING_BELOW = { 1: 'mb-3', 2: '', 3: '' } as const;

export type HeadingLevel = keyof typeof NOTE_HEADING_CLASS;

/** `#` counts past three are drawn as level 3. */
export const headingLevel = (hashes: number): HeadingLevel => Math.min(3, hashes) as HeadingLevel;
