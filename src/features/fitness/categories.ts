import type { ExerciseCategory } from '@/types/database';

/** Dutch labels, in the order the picker shows them. */
export const CATEGORY_LABELS: Record<ExerciseCategory, string> = {
  chest: 'Borst',
  back: 'Rug',
  shoulders: 'Schouders',
  legs: 'Benen',
  biceps: 'Biceps',
  triceps: 'Triceps',
  abs: 'Core',
};

export const CATEGORIES = Object.keys(CATEGORY_LABELS) as ExerciseCategory[];
