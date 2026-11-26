import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, StatusBar, Platform } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from '../hooks/useAuth';
import { useSyncStore } from '../hooks/useSync';
import { getDatabase } from '../constants/sqlite';
import { initEvidenceDirectory } from '../constants/fileStore';
import { registerForNotifications } from '../constants/notifications';
import { useNetworkMonitor } from '../hooks/useNetwork';

// Hold native splash screen during startup initialization
SplashScreen.preventAutoHideAsync().catch(() => {});

const queryClient = new QueryClient();

export default function RootLayout() {
  const [appIsReady, setAppIsReady] = useState(false);
  const { initializeAuth } = useAuthStore();
  const { isOnline, isSyncing, refreshPendingCount } = useSyncStore();

  // Activate continuous network state monitor
  useNetworkMonitor();

  useEffect(() => {
    async function prepareApp() {
      try {
        console.log('[Startup] Initializing FieldLog offline services...');
        // 1. Initialize SQLite Database Schema
        await getDatabase();
        // 2. Initialize Persistent Evidence Directory
        await initEvidenceDirectory();
        // 3. Register Notifications
        await registerForNotifications();
        // 4. Restore Authentication Session
        await initializeAuth();
        // 5. Refresh Sync Queue Count
        await refreshPendingCount();
        console.log('[Startup] FieldLog mobile initialization complete.');
      } catch (e) {
        console.warn('[Startup] Warning during app preparation:', e);
      } finally {
        setAppIsReady(true);
        await SplashScreen.hideAsync().catch(() => {});
      }
    }

    prepareApp();
  }, []);

  if (!appIsReady) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#0b1329" />

        {/* Offline & Sync Status Banner */}
        {!isOnline && (
          <View style={styles.offlineBanner}>
            <Text style={styles.bannerText}>
              ⚡ You're offline. Your inspections are safely saved on this device.
            </Text>
          </View>
        )}

        {isOnline && isSyncing && (
          <View style={styles.syncBanner}>
            <Text style={styles.syncBannerText}>
              🔄 Syncing inspection reports with supervisor operations...
            </Text>
          </View>
        )}

        <Stack
          screenOptions={{
            headerStyle: {
              backgroundColor: '#0b1329',
            },
            headerTintColor: '#ffffff',
            headerTitleStyle: {
              fontWeight: '700',
              fontSize: 18,
            },
            contentStyle: {
              backgroundColor: '#f8fafc',
            },
          }}
        >
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="inspection/[taskId]"
            options={{
              title: 'Perform Field Inspection',
              presentation: 'modal',
              headerBackTitle: 'Cancel',
            }}
          />
          <Stack.Screen
            name="tasks/[id]"
            options={{
              title: 'Inspection Task Details',
              headerBackTitle: 'Back',
            }}
          />
        </Stack>
      </View>
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b1329',
  },
  offlineBanner: {
    backgroundColor: '#b45309',
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  syncBanner: {
    backgroundColor: '#0f766e',
    paddingVertical: 6,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncBannerText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
});
