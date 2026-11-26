import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export function SyncBanner({ isOnline, isSyncing }) {
  if (!isOnline) {
    return (
      <View style={styles.offlineBanner}>
        <Text style={styles.bannerText}>
          ⚡ You're offline. Your inspections are safely saved on this device.
        </Text>
      </View>
    );
  }

  if (isSyncing) {
    return (
      <View style={styles.syncBanner}>
        <Text style={styles.syncBannerText}>
          🔄 Syncing inspection reports with supervisor operations...
        </Text>
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  offlineBanner: {
    backgroundColor: '#b45309',
    paddingVertical: 7,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  bannerText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  syncBanner: {
    backgroundColor: '#0f766e',
    paddingVertical: 7,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  syncBannerText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
});

export default SyncBanner;
