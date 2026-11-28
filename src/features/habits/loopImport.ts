// Pure mapping of a Loop Habit Tracker CSV export to Atlas habits and check-ins (no I/O).

export interface LoopHabit {
  position: number;
  name: string;
  kind: 'yes_no' | 'numeric';
  unit: string | null;
}

export interface LoopCheckin {
  /** Index into the habits array. */
  habit: number;
  day: string;
  value: number | null;
}

/** RFC 4180 CSV: quoted fields may hold commas, quotes ("") and newlines. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

export function parseHabits(habitsCsv: string): LoopHabit[] {
  const [header, ...rows] = parseCsv(habitsCsv);
  const [position, name, type, unit] = ['Position', 'Name', 'Type', 'Unit'].map((column) =>
    header.indexOf(column),
  );
  if ([position, name, type, unit].includes(-1)) throw new Error('Unexpected Habits.csv header');

  return rows
    .filter((row) => row.length > 1)
    .map((row) => ({
      position: Number(row[position]),
      name: row[name].trim(),
      kind: row[type] === 'NUMERICAL' ? 'numeric' : 'yes_no',
      // Loop's "score" only says the value is a rating, not a unit.
      unit: row[unit].trim() === 'score' ? null : row[unit].trim() || null,
    }));
}

/**
 * Check-ins from the wide Checkmarks.csv (one column per habit, in Habits.csv order).
 * Only real entries count: YES_MANUAL, and numeric values above zero (Loop stores them ×1000).
 * YES_AUTO is Loop's own streak bookkeeping, and NO/UNKNOWN mean "not done", so they get no row.
 */
export function parseCheckins(checkmarksCsv: string, habits: readonly LoopHabit[]): LoopCheckin[] {
  const [header, ...rows] = parseCsv(checkmarksCsv);
  habits.forEach((habit, index) => {
    if (header[index + 1] !== habit.name) {
      throw new Error(
        `Checkmarks.csv column ${index + 1} is "${header[index + 1]}", expected "${habit.name}"`,
      );
    }
  });

  const checkins: LoopCheckin[] = [];
  for (const row of rows) {
    const day = row[0];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) continue;
    habits.forEach((habit, index) => {
      const raw = row[index + 1];
      if (habit.kind === 'numeric') {
        const value = Number(raw) / 1000;
        if (/^\d+$/.test(raw) && value > 0) checkins.push({ habit: index, day, value });
      } else if (raw === 'YES_MANUAL') {
        checkins.push({ habit: index, day, value: null });
      }
    });
  }
  return checkins;
}
