import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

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
export async function registerForNotifications(): Promise<boolean> {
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

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'FieldLog Tasks',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#0d9488',
      });
    }

    return true;
  } catch (err) {
    console.warn('[Notifications] Error registering notifications:', err);
    return false;
  }
}

/**
 * Trigger immediate local notification
 */
export async function showLocalNotification(title: string, body: string, data?: any): Promise<void> {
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
export async function scheduleDeadlineReminder(
  taskTitle: string,
  deadlineDate: Date
): Promise<string | null> {
  try {
    // Schedule reminder 2 hours before deadline if deadline is in the future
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
    console.warn('[Notifications] Failed to schedule deadline reminder:', err);
    return null;
  }
}
