/**
 * Type for notes, shared by the read view and the editor so a line sits in the same place in both.
 * No fixed line heights: in an Android input they measure differently from how the text lays out.
 */
export const NOTE_TEXT_CLASS = 'text-[16px] font-normal';

/** Headings are heavier than the note text and a step larger per level. */
export const NOTE_HEADING_CLASS = {
  1: 'text-[21px] font-medium',
  2: 'text-[18px] font-medium',
  3: 'text-[16px] font-medium',
} as const;

/** Space above a heading that isn't the first line. */
export const NOTE_HEADING_SPACE = { 1: 'mt-3', 2: 'mt-2', 3: 'mt-1' } as const;

/** Space under a heading: only the biggest one gets as much as it has above. */
export const NOTE_HEADING_BELOW = { 1: 'mb-2', 2: '', 3: '' } as const;

/**
 * The field around the lines. It grows to the bottom of a `fill` screen, so a tap anywhere below the
 * text lands in it; the room at its end lets the last line rise above the keyboard.
 */
export const NOTE_FIELD_CLASS = 'min-h-32 grow border-t border-line pb-24 pt-4';

/** How far a list line at this depth sits in, the same while reading and editing. */
export const listIndent = (depth: number) => depth * 14;

export type HeadingLevel = keyof typeof NOTE_HEADING_CLASS;

/** `#` counts past three are drawn as level 3. */
export const headingLevel = (hashes: number): HeadingLevel => Math.min(3, hashes) as HeadingLevel;
