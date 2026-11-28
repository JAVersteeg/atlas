// Personal records, FitNotes-style: the best weight per rep count. Bodyweight exercises flip it to
// the most reps per added weight (0 kg included), and timed sets count the longest time per weight.
// A set is a record when it beat every earlier set of its kind, so trophies stay.
import { sortSets, type ExerciseSet } from '@/features/fitness/sets';

type RecordSet = Pick<ExerciseSet, 'id' | 'day' | 'position' | 'weight_kg' | 'reps' | 'seconds'>;

/** The group a set competes in and its score within that group; higher wins. */
function scoreOf(set: RecordSet, bodyweight: boolean): [string, number] {
  if (set.seconds !== null) return [`t${set.weight_kg}`, set.seconds];
  if (bodyweight) return [`w${set.weight_kg}`, set.reps ?? 0];
  return [`r${set.reps}`, set.weight_kg];
}

/** Ids of the sets that were a record when lifted. */
export function recordSetIds(sets: readonly RecordSet[], bodyweight: boolean): Set<string> {
  const best = new Map<string, number>();
  const records = new Set<string>();
  for (const set of sortSets(sets)) {
    const [key, score] = scoreOf(set, bodyweight);
    const previous = best.get(key);
    if (previous === undefined || score > previous) {
      best.set(key, score);
      records.add(set.id);
    }
  }
  return records;
}
