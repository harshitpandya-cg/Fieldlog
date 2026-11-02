import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, StatusBar, Platform } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from '../src/store/authStore';
import { useSyncStore } from '../src/store/syncStore';
import { getDatabase } from '../src/database/sqlite';
import { initEvidenceDirectory } from '../src/services/fileStore';
import { registerForNotifications } from '../src/services/notifications';
import { useNetworkMonitor } from '../src/hooks/useNetwork';

// Native Feature 10: Hold native splash screen during startup initialization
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
        // Native Feature 10: Smoothly dismiss splash screen once services are ready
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
            headerStyle: { backgroundColor: '#0b1329' },
            headerTintColor: '#ffffff',
            headerTitleStyle: { fontWeight: 'bold' },
            contentStyle: { backgroundColor: '#f8fafc' },
          }}
        >
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="tasks/[id]"
            options={{
              title: 'Inspection Details',
              headerBackTitle: 'Tasks',
            }}
          />
          <Stack.Screen
            name="inspection/[taskId]"
            options={{
              title: 'Perform Inspection',
              headerBackTitle: 'Details',
              gestureEnabled: false,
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
    backgroundColor: '#d97706',
    paddingVertical: 7,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  bannerText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  syncBanner: {
    backgroundColor: '#0d9488',
    paddingVertical: 7,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  syncBannerText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
});
