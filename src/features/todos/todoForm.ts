import { addDays, format } from 'date-fns';

import { dueLabel } from '@/features/todos/dueLabel';
import { fromDayKey, toDayKey } from '@/lib/days';
import type { Database } from '@/types/database';

export type Todo = Database['public']['Tables']['todos']['Row'];
export type TodoPayload = Pick<
  Database['public']['Tables']['todos']['Insert'],
  'list_id' | 'title' | 'notes' | 'due_date' | 'remind_at' | 'context'
>;

/** Whether a todo is for work or for yourself; independent of its list. */
export type TodoContext = 'private' | 'work';
export const TODO_CONTEXT_LABELS: Record<TodoContext, string> = { private: 'Privé', work: 'Werk' };

/** The database stores free text; anything but `work` counts as private. */
export function todoContext(todo: Pick<Todo, 'context'>): TodoContext {
  return todo.context === 'work' ? 'work' : 'private';
}

/** `auto`: the due day at the default time; `custom`: its own day and time; `off`: none. */
export type ReminderMode = 'auto' | 'off' | 'custom';

export interface TodoFormValues {
  title: string;
  notes: string;
  listId: string | null;
  context: TodoContext;
  dueDate: string | null;
  reminderMode: ReminderMode;
  reminderDate: string | null;
  /** `HH:mm`, for custom reminders. */
  reminderTime: string;
}

export type TodoFormResult = { ok: true; payload: TodoPayload } | { ok: false; error: string };

/** A todo with a due date reminds you at this time on that day, unless told otherwise. */
export const DEFAULT_REMINDER_TIME = '09:00';

export function emptyForm(listId: string | null, dueDate: string | null = null): TodoFormValues {
  return {
    title: '',
    notes: '',
    listId,
    context: 'private',
    dueDate,
    reminderMode: 'auto',
    reminderDate: null,
    reminderTime: DEFAULT_REMINDER_TIME,
  };
}

/** A time as typed (`9:30`, `09.30`, `930`) to hours and minutes, or null when it isn't a time. */
export function parseTime(text: string): { hours: number; minutes: number } | null {
  const match = /^(?:([01]?\d|2[0-3])[:.]([0-5]\d)|([01]?\d|2[0-3])([0-5]\d))$/.exec(text.trim());
  if (!match) return null;
  return { hours: Number(match[1] ?? match[3]), minutes: Number(match[2] ?? match[4]) };
}

/** A typed time as `HH:mm`, or null when it isn't a time. */
export function normalizeTime(text: string): string | null {
  const parsed = parseTime(text);
  if (!parsed) return null;
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(parsed.hours)}:${pad(parsed.minutes)}`;
}

/** A day and `HH:mm` in the device's time zone, as the ISO timestamp the database stores. */
export function toRemindAt(day: string, time: string): string | null {
  const parsed = parseTime(time);
  if (!parsed) return null;
  const date = fromDayKey(day);
  date.setHours(parsed.hours, parsed.minutes, 0, 0);
  return date.toISOString();
}

/** Validates the form and turns it into what the database stores. Past reminders are refused. */
export function buildPayload(values: TodoFormValues, now: Date = new Date()): TodoFormResult {
  const title = values.title.trim();
  if (!title) return { ok: false, error: 'Geef de todo een titel.' };
  if (!values.listId) return { ok: false, error: 'Kies een lijst.' };

  let remindAt: string | null = null;
  if (values.reminderMode === 'auto' && values.dueDate) {
    // The default time may already be gone today; then there is simply no reminder.
    const at = toRemindAt(values.dueDate, DEFAULT_REMINDER_TIME);
    remindAt = at && new Date(at) > now ? at : null;
  } else if (values.reminderMode === 'custom') {
    if (!values.reminderDate) return { ok: false, error: 'Kies een dag voor de herinnering.' };
    remindAt = toRemindAt(values.reminderDate, values.reminderTime);
    if (!remindAt) return { ok: false, error: 'Vul de tijd in als uu:mm, bijvoorbeeld 09:00.' };
    if (new Date(remindAt) <= now) {
      return { ok: false, error: 'De herinnering ligt in het verleden.' };
    }
  }

  return {
    ok: true,
    payload: {
      list_id: values.listId,
      context: values.context,
      title,
      notes: values.notes.trim() || null,
      due_date: values.dueDate,
      remind_at: remindAt,
    },
  };
}

/** The form for an existing todo: a reminder at the default time on the due day shows as `auto`. */
export function formFromTodo(todo: Todo): TodoFormValues {
  const base = {
    title: todo.title,
    notes: todo.notes ?? '',
    listId: todo.list_id,
    context: todoContext(todo),
    dueDate: todo.due_date,
  };
  if (!todo.remind_at) {
    return {
      ...base,
      reminderMode: 'off',
      reminderDate: null,
      reminderTime: DEFAULT_REMINDER_TIME,
    };
  }
  const at = new Date(todo.remind_at);
  const reminderDate = toDayKey(at);
  const reminderTime = format(at, 'HH:mm');
  const isAuto = reminderDate === todo.due_date && reminderTime === DEFAULT_REMINDER_TIME;
  return { ...base, reminderMode: isAuto ? 'auto' : 'custom', reminderDate, reminderTime };
}

/** The reminder as one short line for a settings row: "Geen", "Op de dag, 09:00", "Morgen, 14:30". */
export function reminderSummary(values: TodoFormValues, today: string): string {
  if (values.reminderMode === 'off') return 'Geen';
  if (values.reminderMode === 'auto') {
    return values.dueDate ? `Op de dag, ${DEFAULT_REMINDER_TIME}` : 'Geen';
  }
  return values.reminderDate
    ? `${dueLabel(values.reminderDate, today)}, ${values.reminderTime}`
    : 'Kies een dag';
}

/** `HH:mm` moved by some minutes, wrapping around midnight; an invalid time counts as the default. */
export function stepTime(time: string, deltaMinutes: number): string {
  const { hours, minutes } = parseTime(time) ?? parseTime(DEFAULT_REMINDER_TIME)!;
  const total = (((hours * 60 + minutes + deltaMinutes) % 1440) + 1440) % 1440;
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

/** What leaving the edit screen does: nothing changed, save the changes, or stay and say why. */
export type LeaveOutcome =
  | { action: 'leave' }
  | { action: 'save'; payload: TodoPayload }
  | { action: 'stay'; error: string };

/** Going back saves valid changes; invalid ones keep you on the screen. */
export function leaveOutcome(
  values: TodoFormValues,
  initial: TodoFormValues,
  now: Date = new Date(),
): LeaveOutcome {
  if (JSON.stringify(values) === JSON.stringify(initial)) return { action: 'leave' };
  const result = buildPayload(values, now);
  return result.ok
    ? { action: 'save', payload: result.payload }
    : { action: 'stay', error: result.error };
}

/** The days the reminder dialog offers as chips: today, tomorrow, and the due day when there is one. */
export function reminderDayChoices(
  today: string,
  dueDate: string | null,
): { key: 'today' | 'tomorrow' | 'due'; label: string; day: string | null }[] {
  return [
    { key: 'today', label: 'Vandaag', day: today },
    { key: 'tomorrow', label: 'Morgen', day: toDayKey(addDays(fromDayKey(today), 1)) },
    { key: 'due', label: 'Op de dag zelf', day: dueDate },
  ];
}
