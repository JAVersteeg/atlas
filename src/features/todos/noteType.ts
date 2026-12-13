/**
 * Type for notes, shared by the read view and the editor so a line sits in the same place in both.
 * No fixed line heights: in an Android input they measure differently from how the text lays out.
 */
export const NOTE_TEXT_CLASS = 'font-geo text-[1rem] font-normal';

export const NOTE_HEADING_CLASS = {
  1: 'font-engraved text-[1.25rem] font-normal',
  2: 'font-engraved text-[1.125rem] font-normal',
  3: 'font-engraved text-[1rem] font-normal',
} as const;

/** Space above a heading that isn't the first line. */
export const NOTE_HEADING_SPACE = { 1: 'mt-2', 2: 'mt-2', 3: 'mt-1' } as const;

export type HeadingLevel = keyof typeof NOTE_HEADING_CLASS;

/** `#` counts past three are drawn as level 3. */
export const headingLevel = (hashes: number): HeadingLevel => Math.min(3, hashes) as HeadingLevel;
