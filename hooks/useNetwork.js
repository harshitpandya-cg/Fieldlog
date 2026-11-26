import { useEffect } from 'react';
import * as Network from 'expo-network';
import { useSyncStore } from './useSync';

/**
 * Native Feature 8: Network Connection Monitoring
 * Tracks device reachability, displays offline banners, and reactively activates sync queue.
 */
export function useNetworkMonitor() {
  const { isOnline, setOnline } = useSyncStore();

  useEffect(() => {
    let isMounted = true;

    async function checkInitialNetwork() {
      try {
        const state = await Network.getNetworkStateAsync();
        if (isMounted) {
          const connected = !!state.isConnected && !!state.isInternetReachable;
          setOnline(connected);
        }
      } catch (err) {
        console.warn('[useNetworkMonitor] Error checking network:', err);
      }
    }

    checkInitialNetwork();

    // Periodic network check every 10 seconds for real-time field state
    const interval = setInterval(async () => {
      try {
        const state = await Network.getNetworkStateAsync();
        if (isMounted) {
          const connected = !!state.isConnected && state.isInternetReachable !== false;
          setOnline(connected);
        }
      } catch (e) {
        // Ignore network check failure
      }
    }, 10000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [setOnline]);

  return { isOnline };
}

export default useNetworkMonitor;
