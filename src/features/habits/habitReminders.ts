import { normalizeTime } from '@/features/todos/todoForm';

export const MAX_HABIT_REMINDERS = 5;
export const DEFAULT_HABIT_REMINDER_TIME = '21:00';
export const HABIT_REMINDER_TITLE = 'Gewoontes';
export const HABIT_REMINDER_BODY = 'Vul je gewoontes van vandaag in.';

/** A daily reminder: `time` is `HH:mm`, `label` replaces the default text when not empty. */
export interface HabitReminder {
  time: string;
  label: string;
}

/** The identifier the OS schedules a reminder under; one reminder per time of day. */
export function habitReminderId(time: string): string {
  return `habit-reminder-${time}`;
}

/** The notification text for a reminder. */
export function habitReminderText(label: string): { title: string; body: string } {
  return { title: HABIT_REMINDER_TITLE, body: label.trim() || HABIT_REMINDER_BODY };
}

/** Reads a reminder back from a scheduled notification's `data`; null when it isn't one. */
export function parseHabitReminder(data: unknown): HabitReminder | null {
  if (typeof data !== 'object' || data === null) return null;
  const { habitReminder, label } = data as Record<string, unknown>;
  if (typeof habitReminder !== 'string' || !normalizeTime(habitReminder)) return null;
  return { time: habitReminder, label: typeof label === 'string' ? label : '' };
}

export function sortReminders(reminders: readonly HabitReminder[]): HabitReminder[] {
  return [...reminders].sort((a, b) => a.time.localeCompare(b.time));
}

/** Why a reminder can't be added, in Dutch; null when it can. */
export function addReminderError(existing: readonly HabitReminder[], time: string): string | null {
  if (existing.some((reminder) => reminder.time === time)) {
    return `Er is al een herinnering om ${time}.`;
  }
  if (existing.length >= MAX_HABIT_REMINDERS) {
    return `Je kunt maximaal ${MAX_HABIT_REMINDERS} herinneringen instellen.`;
  }
  return null;
}
