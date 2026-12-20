import { useCallback, useEffect, useState } from 'react';
import { AppState, Linking } from 'react-native';

import {
  cancelHabitReminder,
  listHabitReminders,
  scheduleHabitReminder,
} from '@/features/habits/habitReminderStore';
import { addReminderError, type HabitReminder } from '@/features/habits/habitReminders';
import { notificationsAllowed } from '@/features/notifications/registerPush';

/** The daily habit reminders on this device, and what changes them. */
export function useHabitReminders() {
  const [reminders, setReminders] = useState<HabitReminder[]>([]);
  const [allowed, setAllowed] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Bumped to read the schedule and permission again.
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((current) => current + 1), []);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const [list, granted] = await Promise.all([
          listHabitReminders(),
          notificationsAllowed(false),
        ]);
        if (cancelled) return;
        setReminders(list);
        setAllowed(granted);
      } catch (cause) {
        console.warn('Could not load habit reminders:', cause);
        if (!cancelled) setError('Herinneringen laden mislukt.');
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [version]);

  // Back from the system settings, where permission may have changed.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') reload();
    });
    return () => subscription.remove();
  }, [reload]);

  /** Resolves to true once the reminder is scheduled. Asks for permission the first time. */
  const add = useCallback(
    async (time: string, label: string): Promise<boolean> => {
      const problem = addReminderError(reminders, time);
      if (problem) {
        setError(problem);
        return false;
      }
      try {
        const granted = await notificationsAllowed(true);
        setAllowed(granted);
        if (!granted) {
          setError('Meldingen staan uit. Zet ze aan in de instellingen.');
          return false;
        }
        await scheduleHabitReminder({ time, label });
        setError(null);
        reload();
        return true;
      } catch (cause) {
        console.warn('Could not schedule habit reminder:', cause);
        setError('Herinnering instellen mislukt.');
        return false;
      }
    },
    [reminders, reload],
  );

  const remove = useCallback(
    async (time: string) => {
      try {
        await cancelHabitReminder(time);
        setError(null);
      } catch (cause) {
        console.warn('Could not cancel habit reminder:', cause);
        setError('Herinnering verwijderen mislukt.');
      }
      reload();
    },
    [reload],
  );

  const openSettings = useCallback(() => {
    void Linking.openSettings();
  }, []);

  return { reminders, allowed, isLoading, error, add, remove, openSettings, reload };
}
