import { useEffect, useRef } from 'react';
import { notificationsApi } from '../constants/api';
import { showLocalNotification } from '../constants/notifications';
import { useAuthStore } from './useAuth';
import { useSyncStore } from './useSync';

/**
 * Real-time notification listener and dashboard sync hook
 * Polls the notifications endpoint every intervalMs (default 4000ms) when online.
 * When a new notification arrives:
 * 1. Triggers device local notification
 * 2. Calls onNewNotification callback to instantly update the active dashboard
 * 3. Marks notification as read
 */
export function useNotificationWatcher({ onNewNotification, intervalMs = 4000 } = {}) {
  const { isAuthenticated } = useAuthStore();
  const { isOnline } = useSyncStore();
  const seenIdsRef = useRef(new Set());
  const isInitialLoadRef = useRef(true);

  useEffect(() => {
    if (!isAuthenticated || !isOnline) return;

    let isMounted = true;

    const checkNotifications = async () => {
      try {
        const res = await notificationsApi.getNotifications();
        if (!isMounted || !res.data?.success) return;

        const notifications = res.data.notifications || [];

        if (isInitialLoadRef.current) {
          // On initial mount, seed the seen set so old notifications don't re-alert
          notifications.forEach((n) => seenIdsRef.current.add(n._id));
          isInitialLoadRef.current = false;
          return;
        }

        const freshNotifications = notifications.filter(
          (n) => !seenIdsRef.current.has(n._id) && !n.isRead
        );

        if (freshNotifications.length > 0) {
          for (const notif of freshNotifications) {
            seenIdsRef.current.add(notif._id);
            // Display native local notification banner
            await showLocalNotification(notif.title, notif.message, notif);
          }

          // Trigger screen-specific live update
          if (onNewNotification) {
            onNewNotification(freshNotifications);
          }

          // Mark delivered notifications as read on server
          notificationsApi.markAsRead('all').catch(() => {});
        }
      } catch (err) {
        // Silent failure if network briefly blips during mobile polling
      }
    };

    // Run check immediately on mount/reconnect
    checkNotifications();

    // Setup periodic polling interval
    const interval = setInterval(checkNotifications, intervalMs);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [isAuthenticated, isOnline, intervalMs, onNewNotification]);
}

export default useNotificationWatcher;
