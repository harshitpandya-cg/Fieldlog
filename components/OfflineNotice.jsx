import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { WifiOff } from 'lucide-react-native';

export function OfflineNotice({ isOnline }) {
  if (isOnline) return null;

  return (
    <View style={styles.container}>
      <WifiOff size={14} color="#ffffff" />
      <Text style={styles.text}>Operating Offline — SQLite Local Mode</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#b45309',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 5,
  },
  text: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
});

export default OfflineNotice;
