import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  MapPin,
  Calendar,
  AlertTriangle,
  Clock,
  Copy,
  CheckCircle2,
  FileCheck,
  ArrowRight,
  Shield,
} from 'lucide-react-native';
import { getOfflineTasks } from '../../constants/sqlite';
import { useNativeFeatures } from '../../hooks/useNativeFeatures';
import { useAuthStore } from '../../hooks/useAuth';

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { copyToClipboard } = useNativeFeatures();
  const { user } = useAuthStore();
  const isSupervisor = user?.role === 'supervisor';

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadTask() {
      const cached = await getOfflineTasks();
      const found = cached.find((t) => t.id === id || t._id === id);
      setTask(found || null);
      setLoading(false);
    }
    loadTask();
  }, [id]);

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#0d9488" />
      </View>
    );
  }

  if (!task) {
    return (
      <View style={styles.centerContainer}>
        <AlertTriangle size={36} color="#94a3b8" />
        <Text style={styles.errorTitle}>Inspection Task Not Found</Text>
        <Text style={styles.errorSubtitle}>
          This task may not be cached offline yet. Return to the dashboard and sync while online.
        </Text>
      </View>
    );
  }

  const coordinatesStr = task.location?.coordinates
    ? `${task.location.coordinates[1].toFixed(5)}, ${task.location.coordinates[0].toFixed(5)}`
    : 'GPS pending';

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Status & Priority Row */}
        <View style={styles.badgeRow}>
          <View style={styles.priorityPill}>
            <Text style={styles.priorityText}>{task.priority?.toUpperCase()} PRIORITY</Text>
          </View>
          <View style={styles.statusPill}>
            <Text style={styles.statusText}>{task.status?.replace('_', ' ').toUpperCase()}</Text>
          </View>
        </View>

        <Text style={styles.title}>{task.title}</Text>

        {/* Location Section */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>INSPECTION SITE LOCATION</Text>
          <View style={styles.detailRow}>
            <MapPin size={16} color="#0d9488" style={{ marginTop: 2 }} />
            <Text style={styles.addressText}>{task.location?.address}</Text>
          </View>

          {/* Copy Coordinates */}
          <View style={styles.coordBox}>
            <Text style={styles.coordText}>GPS: [{coordinatesStr}]</Text>
            <TouchableOpacity
              style={styles.copyBtn}
              onPress={() => copyToClipboard(coordinatesStr, 'GPS Coordinates')}
            >
              <Copy size={12} color="#0d9488" />
              <Text style={styles.copyBtnText}>Copy</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Deadline & Category */}
        <View style={styles.gridRow}>
          <View style={[styles.card, { flex: 1 }]}>
            <Text style={styles.cardLabel}>DEADLINE</Text>
            <View style={styles.detailRow}>
              <Calendar size={14} color="#64748b" />
              <Text style={styles.dateText}>
                {new Date(task.deadline).toLocaleDateString()}
              </Text>
            </View>
          </View>

          <View style={[styles.card, { flex: 1 }]}>
            <Text style={styles.cardLabel}>CATEGORY</Text>
            <Text style={styles.categoryText}>{task.category?.replace('_', ' ').toUpperCase()}</Text>
          </View>
        </View>

        {/* Task Scope */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>SCOPE OF INSPECTION</Text>
          <Text style={styles.description}>{task.description}</Text>
        </View>

        {/* Special Instructions */}
        {task.specialInstructions ? (
          <View style={styles.specialCard}>
            <Shield size={16} color="#d97706" style={{ marginTop: 2 }} />
            <View style={{ flex: 1 }}>
              <Text style={styles.specialTitle}>Safety & Special Instructions</Text>
              <Text style={styles.specialText}>{task.specialInstructions}</Text>
            </View>
          </View>
        ) : null}

        {/* Checklist Preview */}
        <View style={styles.card}>
          <Text style={styles.cardLabel}>
            REQUIRED INSPECTION CHECKLIST ({task.checklistTemplate?.length || 0} ITEMS)
          </Text>
          <View style={styles.checklistList}>
            {task.checklistTemplate?.map((item, idx) => (
              <View key={item.id || idx} style={styles.checkItem}>
                <CheckCircle2 size={14} color="#0d9488" />
                <Text style={styles.checkText}>{item.text}</Text>
                {item.isMandatory && <Text style={styles.mandatoryBadge}>Required</Text>}
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Supervisory Assignment Details or Inspector Action Bar */}
      {isSupervisor ? (
        <View style={styles.supervisorDetailBar}>
          <View style={{ flex: 1 }}>
            <Text style={styles.supervisorDetailLabel}>ASSIGNED FIELD INSPECTOR</Text>
            <Text style={styles.supervisorDetailVal}>
              {task.assignedTo?.name || 'Assigned Field Inspector'}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.backToMonitorBtn}
            onPress={() => router.replace('/(tabs)/monitor')}
            activeOpacity={0.85}
          >
            <Text style={styles.backToMonitorBtnText}>Back to Monitor</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={styles.startBtn}
            onPress={() => router.push(`/inspection/${task.id || task._id}`)}
            activeOpacity={0.85}
          >
            <Text style={styles.startBtnText}>Start Field Inspection</Text>
            <ArrowRight size={18} color="#ffffff" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 110,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    backgroundColor: '#f8fafc',
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginTop: 12,
  },
  errorSubtitle: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 6,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  priorityPill: {
    backgroundColor: '#fee2e2',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#b91c1c',
  },
  statusPill: {
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 16,
    lineHeight: 26,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 12,
  },
  cardLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  addressText: {
    fontSize: 13,
    color: '#1e293b',
    fontWeight: '600',
    flex: 1,
  },
  coordBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderRadius: 8,
    padding: 8,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  coordText: {
    fontSize: 11,
    fontFamily: 'monospace',
    color: '#475569',
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#f0fdfa',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    minHeight: 32,
    justifyContent: 'center',
  },
  copyBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0d9488',
  },
  gridRow: {
    flexDirection: 'row',
    gap: 10,
  },
  dateText: {
    fontSize: 13,
    color: '#0f172a',
    fontWeight: '600',
  },
  categoryText: {
    fontSize: 12,
    color: '#0f172a',
    fontWeight: '700',
  },
  description: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 18,
  },
  specialCard: {
    backgroundColor: '#fffbeb',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#fde68a',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 12,
  },
  specialTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400e',
  },
  specialText: {
    fontSize: 12,
    color: '#78350f',
    marginTop: 2,
    lineHeight: 16,
  },
  checklistList: {
    gap: 8,
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  checkText: {
    fontSize: 12,
    color: '#334155',
    flex: 1,
    lineHeight: 18,
  },
  mandatoryBadge: {
    fontSize: 9,
    fontWeight: '700',
    color: '#dc2626',
    backgroundColor: '#fef2f2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  startBtn: {
    backgroundColor: '#0d9488',
    borderRadius: 12,
    paddingVertical: 14,
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#0d9488',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  startBtnText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  supervisorDetailBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  supervisorDetailLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748b',
    letterSpacing: 0.5,
  },
  supervisorDetailVal: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
    marginTop: 2,
  },
  backToMonitorBtn: {
    backgroundColor: '#0f172a',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    minHeight: 42,
    justifyContent: 'center',
  },
  backToMonitorBtnText: {
    color: '#38bdf8',
    fontSize: 12,
    fontWeight: '700',
  },
});
