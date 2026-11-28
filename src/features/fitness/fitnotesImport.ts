// Pure mapping of a FitNotes CSV export to Atlas exercises and sets (no I/O).
import type { ExerciseCategory, ExerciseKind } from '@/types/database';

export interface FitNotesExercise {
  name: string;
  category: ExerciseCategory;
  kind: ExerciseKind;
  bodyweight: boolean;
}

export interface FitNotesSet {
  /** Index into the exercises array. */
  exercise: number;
  day: string;
  /** 1-based order within the exercise's day, following the CSV order. */
  position: number;
  weightKg: number;
  reps: number | null;
  seconds: number | null;
}

export interface FitNotesImport {
  exercises: FitNotesExercise[];
  sets: FitNotesSet[];
  /** Rows with neither reps nor time (distance-only or empty). */
  skipped: number;
}

const CATEGORIES: Record<string, ExerciseCategory> = {
  Abs: 'abs',
  Back: 'back',
  Biceps: 'biceps',
  Chest: 'chest',
  Legs: 'legs',
  Shoulders: 'shoulders',
  Triceps: 'triceps',
};

/** FitNotes writes durations as `h:mm:ss`; 0 or empty means no time. */
export function parseDuration(raw: string): number | null {
  const match = /^(\d+):(\d{2}):(\d{2})$/.exec(raw.trim());
  if (!match) return null;
  const seconds = Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
  return seconds > 0 ? seconds : null;
}

/** Rows as returned by `parseCsv`, header included. */
export function parseFitNotes(rows: readonly string[][]): FitNotesImport {
  const [header, ...body] = rows;
  const columns = ['Date', 'Exercise', 'Category', 'Weight', 'Weight Unit', 'Reps', 'Time'];
  const [date, exercise, category, weight, weightUnit, reps, time] = columns.map((column) =>
    header.indexOf(column),
  );
  if ([date, exercise, category, weight, weightUnit, reps, time].includes(-1)) {
    throw new Error('Unexpected FitNotes header');
  }

  const exercises: FitNotesExercise[] = [];
  const indexByName = new Map<string, number>();
  const zeroWeightSets: number[] = [];
  const setCounts: number[] = [];
  const positions = new Map<string, number>();
  const sets: FitNotesSet[] = [];
  let skipped = 0;

  for (const raw of body) {
    // FitNotes doesn't quote names with commas: fold the surplus fields back into the name.
    const surplus = raw.length - header.length;
    const row =
      surplus > 0
        ? [
            ...raw.slice(0, exercise),
            raw.slice(exercise, exercise + surplus + 1).join(','),
            ...raw.slice(exercise + surplus + 1),
          ]
        : raw;
    const day = row[date];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day ?? '')) continue;

    const name = row[exercise].trim();
    let index = indexByName.get(name);
    if (index === undefined) {
      const mapped = CATEGORIES[row[category].trim()];
      if (!mapped) throw new Error(`Unknown FitNotes category "${row[category]}" for ${name}`);
      index =
        exercises.push({ name, category: mapped, kind: 'weight_reps', bodyweight: false }) - 1;
      indexByName.set(name, index);
      zeroWeightSets[index] = 0;
      setCounts[index] = 0;
    }

    const weightKg = Number(row[weight]) || 0;
    const unit = row[weightUnit].trim();
    if (weightKg > 0 && unit !== 'kgs') throw new Error(`Unsupported weight unit "${unit}"`);
    const repCount = Number(row[reps]) || null;
    const seconds = parseDuration(row[time]);
    if (repCount === null && seconds === null) {
      skipped++;
      continue;
    }

    if (seconds !== null) exercises[index].kind = 'time';
    if (weightKg === 0) zeroWeightSets[index]++;
    setCounts[index]++;

    const key = `${index}|${day}`;
    const position = (positions.get(key) ?? 0) + 1;
    positions.set(key, position);
    sets.push({ exercise: index, day, position, weightKg, reps: repCount, seconds });
  }

  exercises.forEach((entry, index) => {
    entry.bodyweight = zeroWeightSets[index] * 2 > setCounts[index];
  });
  return { exercises, sets, skipped };
}
