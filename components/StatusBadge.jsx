import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export function StatusBadge({ status, label }) {
  const getStyle = (s) => {
    switch (s) {
      case 'critical':
      case 'rejected':
      case 'sync_failed':
        return { bg: '#fee2e2', color: '#b91c1c' };
      case 'high':
      case 'pending_sync':
        return { bg: '#ffedd5', color: '#c2410c' };
      case 'medium':
      case 'in_progress':
        return { bg: '#fef3c7', color: '#b45309' };
      case 'low':
      case 'completed':
      case 'approved':
      case 'synced':
        return { bg: '#d1fae5', color: '#047857' };
      case 'syncing':
        return { bg: '#ccfbf1', color: '#0f766e' };
      default:
        return { bg: '#f1f5f9', color: '#475569' };
    }
  };

  const styleConfig = getStyle(status);
  const textLabel = label || status?.replace('_', ' ')?.toUpperCase() || 'INFO';

  return (
    <View style={[styles.badge, { backgroundColor: styleConfig.bg }]}>
      <Text style={[styles.badgeText, { color: styleConfig.color }]} numberOfLines={1}>
        {textLabel}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    flexShrink: 0,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});

export default StatusBadge;
