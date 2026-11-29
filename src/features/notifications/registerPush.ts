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

/**
 * Asks for permission and returns this device's Expo push token, or null when it can't have one
 * (permission refused, an emulator, or no EAS project / Firebase credentials set up yet).
 */
export async function registerForPush(): Promise<string | null> {
  if (Platform.OS === 'android') {
    // Android 8+ needs a channel before anything can be shown.
    await setNotificationChannelAsync('default', {
      name: 'Herinneringen',
      importance: AndroidImportance.HIGH,
    });
  }

  const existing = await getPermissionsAsync();
  const granted = existing.granted || (await requestPermissionsAsync()).granted;
  if (!granted) return null;

  try {
    return (await getExpoPushTokenAsync()).data;
  } catch (error) {
    console.warn('No push token yet:', error);
    return null;
  }
}
