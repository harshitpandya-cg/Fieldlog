import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Clock,
  MapPin,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  Calendar,
  ArrowRight,
  ShieldAlert,
  Wifi,
  WifiOff,
} from 'lucide-react-native';
import { useAuthStore } from '../../src/store/authStore';
import { useSyncStore } from '../../src/store/syncStore';
import { getOfflineTasks, cacheOfflineTasks, getOfflineReports } from '../../src/database/sqlite';
import { mobileTasksApi } from '../../src/services/api';
import { Task, LocalReport } from '../../src/types';

export default function InspectorDashboard() {
  const router = useRouter();
  const { user } = useAuthStore();
  const {
    isOnline,
    isSyncing,
    pendingCount,
    lastSyncTime,
    syncMessage,
    syncPendingReports,
    refreshPendingCount,
  } = useSyncStore();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [reports, setReports] = useState<LocalReport[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadLocalData = async () => {
    try {
      const cachedTasks = await getOfflineTasks();
      setTasks(cachedTasks);
      const localReports = await getOfflineReports();
      setReports(localReports);
      await refreshPendingCount();
    } catch (err) {
      console.warn('[Dashboard] Error loading offline data:', err);
    }
  };

  const fetchServerTasks = async () => {
    if (!isOnline) {
      await loadLocalData();
      return;
    }

    try {
      setRefreshing(true);
      const res = await mobileTasksApi.getMyTasks();
      if (res.data?.success && res.data.tasks) {
        await cacheOfflineTasks(res.data.tasks);
        setTasks(res.data.tasks);
      }
    } catch (err) {
      console.warn('[Dashboard] Could not fetch server tasks, falling back to local SQLite:', err);
      await loadLocalData();
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadLocalData();
    fetchServerTasks();
  }, [isOnline]);

  const assignedTasks = tasks.filter((t) => t.status === 'assigned');
  const inProgressTasks = tasks.filter((t) => ['accepted', 'in_progress'].includes(t.status));
  const rejectedReports = reports.filter((r) => r.reviewStatus === 'rejected');

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return '#ef4444';
      case 'high':
        return '#f97316';
      case 'medium':
        return '#f59e0b';
      default:
        return '#64748b';
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={fetchServerTasks} tintColor="#14b8a6" />}
    >
      {/* Inspector Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.welcomeText}>Welcome on shift,</Text>
          <Text style={styles.userName}>{user?.name || 'Field Inspector'}</Text>
          <Text style={styles.userDept}>{user?.department || 'Infrastructure Operations'}</Text>
        </View>
        <View style={[styles.networkBadge, isOnline ? styles.onlineBadge : styles.offlineBadge]}>
          {isOnline ? <Wifi size={13} color="#10b981" /> : <WifiOff size={13} color="#f59e0b" />}
          <Text style={[styles.networkText, isOnline ? styles.onlineText : styles.offlineText]}>
            {isOnline ? 'Online' : 'Offline'}
          </Text>
        </View>
      </View>

      {/* Sync Queue Hub Card */}
      <View style={styles.syncCard}>
        <View style={styles.syncCardHeader}>
          <View>
            <Text style={styles.syncCardTitle}>Offline Synchronization Hub</Text>
            <Text style={styles.syncCardSubtitle}>
              {pendingCount === 0
                ? 'All reports synchronized to central server.'
                : `${pendingCount} report(s) saved locally awaiting upload.`}
            </Text>
          </View>
          <View style={styles.pendingBadge}>
            <Text style={styles.pendingBadgeText}>{pendingCount}</Text>
          </View>
        </View>

        {syncMessage && <Text style={styles.syncStatusNotice}>{syncMessage}</Text>}

        <TouchableOpacity
          style={[styles.syncButton, !isOnline && styles.disabledButton]}
          onPress={() => syncPendingReports()}
          disabled={isSyncing || !isOnline || pendingCount === 0}
          activeOpacity={0.8}
        >
          {isSyncing ? (
            <ActivityIndicator size="small" color="#ffffff" />
          ) : (
            <View style={styles.syncButtonContent}>
              <RefreshCw size={15} color="#ffffff" />
              <Text style={styles.syncButtonText}>
                {pendingCount > 0 ? 'Sync Pending Reports Now' : 'Sync Up to Date'}
              </Text>
            </View>
          )}
        </TouchableOpacity>

        {lastSyncTime && (
          <Text style={styles.lastSyncText}>Last sync verified: {lastSyncTime}</Text>
        )}
      </View>

      {/* Action Required Banner: Rejected Reports */}
      {rejectedReports.length > 0 && (
        <TouchableOpacity
          style={styles.actionRequiredCard}
          onPress={() => router.push('/(tabs)/reports')}
          activeOpacity={0.85}
        >
          <ShieldAlert size={20} color="#ef4444" style={styles.actionIcon} />
          <View style={styles.actionContent}>
            <Text style={styles.actionTitle}>Corrections Requested ({rejectedReports.length})</Text>
            <Text style={styles.actionDesc}>
              Supervisor reviewed your inspection and left feedback. Tap to review.
            </Text>
          </View>
          <ArrowRight size={16} color="#ef4444" />
        </TouchableOpacity>
      )}

      {/* Workload Metric Badges */}
      <View style={styles.metricsRow}>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Assigned</Text>
          <Text style={styles.metricValue}>{assignedTasks.length}</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>In Progress</Text>
          <Text style={[styles.metricValue, { color: '#f59e0b' }]}>{inProgressTasks.length}</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Local Reports</Text>
          <Text style={[styles.metricValue, { color: '#10b981' }]}>{reports.length}</Text>
        </View>
      </View>

      {/* Immediate Priority Tasks List */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>High Priority & Approaching Deadlines</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/tasks')}>
            <Text style={styles.sectionLink}>View All</Text>
          </TouchableOpacity>
        </View>

        {tasks.slice(0, 3).map((task) => {
          const priorityColor = getPriorityColor(task.priority);
          return (
            <TouchableOpacity
              key={task.id}
              style={styles.taskCard}
              onPress={() => router.push(`/tasks/${task.id}`)}
              activeOpacity={0.8}
            >
              <View style={styles.taskHeader}>
                <View style={[styles.priorityPill, { borderColor: priorityColor }]}>
                  <View style={[styles.priorityDot, { backgroundColor: priorityColor }]} />
                  <Text style={[styles.priorityText, { color: priorityColor }]}>
                    {task.priority.toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.taskStatus}>{task.status.replace('_', ' ')}</Text>
              </View>

              <Text style={styles.taskTitle}>{task.title}</Text>
              <View style={styles.taskDetailRow}>
                <MapPin size={13} color="#94a3b8" />
                <Text style={styles.taskDetailText} numberOfLines={1}>
                  {task.location?.address}
                </Text>
              </View>

              <View style={styles.taskFooter}>
                <View style={styles.taskDetailRow}>
                  <Calendar size={13} color="#94a3b8" />
                  <Text style={styles.taskDeadline}>
                    Due: {new Date(task.deadline).toLocaleDateString()}
                  </Text>
                </View>
                <Text style={styles.startActionText}>Open Task →</Text>
              </View>
            </TouchableOpacity>
          );
        })}

        {tasks.length === 0 && (
          <View style={styles.emptyState}>
            <CheckCircle2 size={36} color="#94a3b8" />
            <Text style={styles.emptyTitle}>No Assigned Tasks</Text>
            <Text style={styles.emptySubtitle}>
              Pull down to refresh or check back once tasks are dispatched by your supervisor.
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  welcomeText: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  userName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0f172a',
    marginTop: 2,
  },
  userDept: {
    fontSize: 11,
    color: '#0d9488',
    fontWeight: '600',
    marginTop: 1,
  },
  networkBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  onlineBadge: {
    backgroundColor: '#ecfdf5',
    borderColor: '#a7f3d0',
  },
  offlineBadge: {
    backgroundColor: '#fffbeb',
    borderColor: '#fde68a',
  },
  networkText: {
    fontSize: 10,
    fontWeight: '700',
  },
  onlineText: {
    color: '#065f46',
  },
  offlineText: {
    color: '#92400e',
  },
  syncCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
    marginBottom: 16,
  },
  syncCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  syncCardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  syncCardSubtitle: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  pendingBadge: {
    backgroundColor: '#0f766e',
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pendingBadgeText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  syncStatusNotice: {
    fontSize: 11,
    color: '#0d9488',
    marginTop: 8,
    fontStyle: 'italic',
  },
  syncButton: {
    backgroundColor: '#0d9488',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  disabledButton: {
    backgroundColor: '#94a3b8',
  },
  syncButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  syncButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  lastSyncText: {
    fontSize: 10,
    color: '#94a3b8',
    textAlign: 'center',
    marginTop: 8,
  },
  actionRequiredCard: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  actionIcon: {
    marginRight: 10,
  },
  actionContent: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#b91c1c',
  },
  actionDesc: {
    fontSize: 11,
    color: '#dc2626',
    marginTop: 2,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 10,
    color: '#64748b',
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  metricValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
    marginTop: 2,
  },
  section: {
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sectionLink: {
    fontSize: 12,
    color: '#0d9488',
    fontWeight: '600',
  },
  taskCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 10,
  },
  taskHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  priorityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  priorityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  priorityText: {
    fontSize: 9,
    fontWeight: '700',
  },
  taskStatus: {
    fontSize: 10,
    color: '#64748b',
    textTransform: 'capitalize',
    fontWeight: '500',
  },
  taskTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 6,
  },
  taskDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  taskDetailText: {
    fontSize: 11,
    color: '#64748b',
    flex: 1,
  },
  taskFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  taskDeadline: {
    fontSize: 11,
    color: '#64748b',
  },
  startActionText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0d9488',
  },
  emptyState: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginTop: 8,
  },
  emptySubtitle: {
    fontSize: 11,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 4,
  },
});
