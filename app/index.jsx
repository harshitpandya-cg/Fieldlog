import React, { useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { Shield } from 'lucide-react-native';
import { useAuthStore } from '../hooks/useAuth';

export default function AppEntry() {
  const router = useRouter();
  const { isAuthenticated, isLoading, user } = useAuthStore();

  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated) {
        if (user?.role === 'supervisor') {
          router.replace('/(tabs)/monitor');
        } else {
          router.replace('/(tabs)');
        }
      } else {
        router.replace('/(auth)');
      }
    }
  }, [isAuthenticated, isLoading, user]);

  return (
    <View style={styles.splashContainer}>
      <View style={styles.logoBadge}>
        <Shield size={42} color="#ffffff" />
      </View>
      <Text style={styles.brandTitle}>
        Field<Text style={styles.brandAccent}>Log</Text>
      </Text>
      <Text style={styles.brandTagline}>Mobile Inspection Terminal</Text>
      <ActivityIndicator size="small" color="#14b8a6" style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    backgroundColor: '#0b1329',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  logoBadge: {
    width: 76,
    height: 76,
    borderRadius: 22,
    backgroundColor: '#0d9488',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#14b8a6',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 10,
  },
  brandTitle: {
    fontSize: 32,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  brandAccent: {
    color: '#14b8a6',
  },
  brandTagline: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 6,
    letterSpacing: 0.5,
  },
  loader: {
    marginTop: 32,
  },
});
