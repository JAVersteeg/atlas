import {
  AndroidImportance,
  getExpoPushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications';
import { Platform } from 'react-native';

// A reminder that arrives while the app is open is still shown.
setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export const NOTIFICATION_CHANNEL = 'default';

/** Android 8+ needs a channel before anything can be shown. */
export async function ensureNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await setNotificationChannelAsync(NOTIFICATION_CHANNEL, {
    name: 'Meldingen',
    importance: AndroidImportance.HIGH,
  });
}

/** Whether notifications are allowed, asking when `ask` is set and the user hasn't decided yet. */
export async function notificationsAllowed(ask: boolean): Promise<boolean> {
  const existing = await getPermissionsAsync();
  if (existing.granted) return true;
  if (!ask || !existing.canAskAgain) return false;
  return (await requestPermissionsAsync()).granted;
}

/**
 * Asks for permission and returns this device's Expo push token, or null when it can't have one
 * (permission refused, an emulator, or no EAS project / Firebase credentials set up yet).
 */
export async function registerForPush(): Promise<string | null> {
  await ensureNotificationChannel();
  if (!(await notificationsAllowed(true))) return null;

  try {
    return (await getExpoPushTokenAsync()).data;
  } catch (error) {
    console.warn('No push token yet:', error);
    return null;
  }
}
