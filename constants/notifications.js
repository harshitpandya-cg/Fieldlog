import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';

// Detect Expo Go client environment where push/channels are restricted on Android
const isExpoGo =
  Constants?.appOwnership === 'expo' ||
  Constants?.executionEnvironment === ExecutionEnvironment?.StoreClient ||
  Constants?.executionEnvironment === 'storeClient';

// Configure notification presentation when app is foregrounded
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/**
 * Native Feature 6: Local Notifications & Reminders
 */
export async function registerForNotifications() {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.log('[Notifications] Permission was not granted by user.');
      return false;
    }

    if (Platform.OS === 'android' && !isExpoGo) {
      try {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'FieldLog Tasks',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          lightColor: '#0d9488',
        });
      } catch (channelErr) {
        // Notification channel creation can throw NPE in certain Android environments
      }
    }

    return true;
  } catch (err) {
    console.warn('[Notifications] Error registering notifications:', err?.message || err);
    return false;
  }
}

/**
 * Trigger immediate local notification
 */
export async function showLocalNotification(title, body, data) {
  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data: data || {},
      },
      trigger: null, // show immediately
    });
  } catch (err) {
    console.warn('[Notifications] Failed to schedule local notification:', err);
  }
}

/**
 * Schedule deadline reminder notification
 */
export async function scheduleDeadlineReminder(taskTitle, deadlineDate) {
  try {
    const triggerTime = new Date(deadlineDate.getTime() - 2 * 60 * 60 * 1000);
    if (triggerTime <= new Date()) return null;

    const notifId = await Notifications.scheduleNotificationAsync({
      content: {
        title: `Approaching Deadline: ${taskTitle}`,
        body: `Inspection deadline is in 2 hours. Tap to review site details.`,
      },
      trigger: triggerTime,
    });
    return notifId;
  } catch (err) {
    console.warn('[Notifications] Error scheduling reminder:', err);
    return null;
  }
}
