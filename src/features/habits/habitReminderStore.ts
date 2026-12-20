import {
  cancelScheduledNotificationAsync,
  getAllScheduledNotificationsAsync,
  scheduleNotificationAsync,
  SchedulableTriggerInputTypes,
} from 'expo-notifications';

import {
  habitReminderId,
  habitReminderText,
  parseHabitReminder,
  sortReminders,
  type HabitReminder,
} from '@/features/habits/habitReminders';
import { parseTime } from '@/features/todos/todoForm';
import {
  ensureNotificationChannel,
  NOTIFICATION_CHANNEL,
} from '@/features/notifications/registerPush';

// The OS keeps the schedule: each reminder is a repeating daily notification that carries its own
// time and label, so nothing is stored in the app or the database.

/** The reminders currently scheduled on this device, earliest first. */
export async function listHabitReminders(): Promise<HabitReminder[]> {
  const scheduled = await getAllScheduledNotificationsAsync();
  const reminders = scheduled.flatMap((request) => {
    const reminder = parseHabitReminder(request.content.data);
    return reminder ? [reminder] : [];
  });
  return sortReminders(reminders);
}

/** Schedules a daily reminder at `reminder.time`; one at the same time is replaced. */
export async function scheduleHabitReminder(reminder: HabitReminder): Promise<void> {
  const time = parseTime(reminder.time);
  if (!time) throw new Error(`Invalid reminder time: ${reminder.time}`);
  await ensureNotificationChannel();
  await scheduleNotificationAsync({
    identifier: habitReminderId(reminder.time),
    content: {
      ...habitReminderText(reminder.label),
      data: { habitReminder: reminder.time, label: reminder.label.trim(), tab: 'habits' },
    },
    trigger: {
      type: SchedulableTriggerInputTypes.DAILY,
      hour: time.hours,
      minute: time.minutes,
      channelId: NOTIFICATION_CHANNEL,
    },
  });
}

export async function cancelHabitReminder(time: string): Promise<void> {
  await cancelScheduledNotificationAsync(habitReminderId(time));
}
