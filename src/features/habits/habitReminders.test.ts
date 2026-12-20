import { describe, expect, it } from 'vitest';

import {
  addReminderError,
  habitReminderText,
  MAX_HABIT_REMINDERS,
  parseHabitReminder,
  sortReminders,
} from '@/features/habits/habitReminders';

describe('habitReminderText', () => {
  it('falls back to the default body without a label', () => {
    expect(habitReminderText('  ')).toEqual({
      title: 'Gewoontes',
      body: 'Vul je gewoontes van vandaag in.',
    });
  });

  it('uses the label as the body', () => {
    expect(habitReminderText(' Sporten niet vergeten ').body).toBe('Sporten niet vergeten');
  });
});

describe('parseHabitReminder', () => {
  it('reads a reminder from notification data', () => {
    expect(parseHabitReminder({ habitReminder: '21:00', label: 'x' })).toEqual({
      time: '21:00',
      label: 'x',
    });
    expect(parseHabitReminder({ habitReminder: '08:30' })).toEqual({ time: '08:30', label: '' });
  });

  it('ignores other notifications', () => {
    expect(parseHabitReminder({ todoId: 't1' })).toBeNull();
    expect(parseHabitReminder({ habitReminder: 'soon' })).toBeNull();
    expect(parseHabitReminder(null)).toBeNull();
  });
});

describe('sortReminders', () => {
  it('orders by time of day', () => {
    const sorted = sortReminders([
      { time: '21:00', label: '' },
      { time: '08:00', label: '' },
    ]);
    expect(sorted.map((reminder) => reminder.time)).toEqual(['08:00', '21:00']);
  });
});

describe('addReminderError', () => {
  it('refuses a time that is already set', () => {
    expect(addReminderError([{ time: '21:00', label: '' }], '21:00')).toMatch(/al een/);
  });

  it('refuses a sixth reminder', () => {
    const full = Array.from({ length: MAX_HABIT_REMINDERS }, (_, i) => ({
      time: `0${i}:00`,
      label: '',
    }));
    expect(addReminderError(full, '21:00')).toMatch(/maximaal 5/);
  });

  it('allows a new time', () => {
    expect(addReminderError([{ time: '08:00', label: '' }], '21:00')).toBeNull();
  });
});
