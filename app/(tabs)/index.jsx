import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Alert,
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
  LayoutDashboard,
  ClipboardList,
  CheckSquare,
  FileText,
  Activity,
  Layers,
} from 'lucide-react-native';
import { useAuthStore } from '../../hooks/useAuth';
import { useSyncStore } from '../../hooks/useSync';
import { useNotificationWatcher } from '../../hooks/useNotificationWatcher';
import {
  getOfflineTasks,
  cacheOfflineTasks,
  getOfflineReports,
  updateReportReviewDecision,
} from '../../constants/sqlite';
import { mobileTasksApi, mobileReportsApi } from '../../constants/api';
import StatusBadge from '../../components/StatusBadge';

export default function FieldInspectorDashboard() {
  const router = useRouter();
  const { user } = useAuthStore();
  const {
    isOnline,
    isSyncing,
    pendingCount,
    syncMessage,
    syncPendingReports,
    refreshPendingCount,
  } = useSyncStore();

  const isSupervisor = user?.role === 'supervisor';

  // Role-based isolation guard: Supervisors must be routed directly to the Command Monitor Center
  useEffect(() => {
    if (isSupervisor) {
      router.replace('/(tabs)/monitor');
    }
  }, [isSupervisor]);

  const [tasks, setTasks] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadInspectorData = async () => {
    try {
      if (isOnline) {
        try {
          const [tasksRes, repRes] = await Promise.allSettled([
            mobileTasksApi.getMyTasks(),
            mobileReportsApi.getMyReports(),
          ]);

          if (tasksRes.status === 'fulfilled' && tasksRes.value?.data?.tasks) {
            setTasks(tasksRes.value.data.tasks);
            await cacheOfflineTasks(tasksRes.value.data.tasks);
          }

          if (repRes.status === 'fulfilled' && repRes.value?.data?.reports) {
            for (const r of repRes.value.data.reports) {
              await updateReportReviewDecision(
                r.clientReportId || r.taskId?._id || r.taskId,
                r.reviewStatus,
                r.supervisorFeedback || ''
              );
            }
          }
        } catch (apiErr) {
          console.warn('[FieldInspectorDashboard] Online fetch failed, loading SQLite cache:', apiErr);
          const cached = await getOfflineTasks();
          setTasks(cached || []);
        }
      } else {
        const cached = await getOfflineTasks();
        setTasks(cached || []);
      }

      const offlineReports = await getOfflineReports();
      setReports(offlineReports || []);
      await refreshPendingCount();
    } catch (err) {
      console.warn('[FieldInspectorDashboard] Error loading tasks:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Live real-time notification listener for supervisor approvals and feedback
  useNotificationWatcher({
    onNewNotification: () => {
      loadInspectorData();
    },
    intervalMs: 3500,
  });

  useEffect(() => {
    loadInspectorData();

    // Live continuous dashboard poll every 6s so supervisor approvals/reviews appear automatically
    if (!isOnline) return;
    const liveTimer = setInterval(() => {
      loadInspectorData();
    }, 6000);

    return () => clearInterval(liveTimer);
  }, [isOnline]);

  const onRefresh = () => {
    setRefreshing(true);
    loadInspectorData();
  };

  const handleManualSync = async () => {
    if (!isOnline) {
      Alert.alert('Offline Mode', 'Cannot sync while offline. Please connect to Wi-Fi or cellular network.');
      return;
    }
    const res = await syncPendingReports();
    if (res.success) {
      Alert.alert('Sync Complete', res.message || 'All offline inspection reports uploaded successfully.');
      loadInspectorData();
    } else {
      Alert.alert('Sync Failed', res.message || 'Some reports could not be synced.');
    }
  };

  // Metrics
  const pendingTasks = tasks.filter((t) => t.status === 'assigned' || t.status === 'in_progress');
  const completedTasks = tasks.filter((t) => t.status === 'completed');
  const highPriorityTasks = pendingTasks.filter((t) => t.priority === 'urgent' || t.priority === 'high');

  if (isSupervisor) {
    return (
      <View style={{ flex: 1, backgroundColor: '#0b1329', alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#38bdf8" />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.contentContainer}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#14b8a6" />}
    >
      {/* Inspector Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.welcomeText}>Field Inspector Terminal</Text>
          <Text style={styles.userName}>{user?.name || 'Field Inspector'}</Text>
          <Text style={styles.userDept}>
            {user?.department || 'Civil Infrastructure'} • {user?.badgeNumber || 'INSP-402'}
          </Text>
        </View>

        <View style={styles.headerRight}>
          <View style={[styles.networkBadge, isOnline ? styles.badgeOnline : styles.badgeOffline]}>
            {isOnline ? <Wifi color="#10b981" size={14} /> : <WifiOff color="#ef4444" size={14} />}
            <Text style={[styles.networkText, { color: isOnline ? '#10b981' : '#ef4444' }]}>
              {isOnline ? 'Online' : 'Offline'}
            </Text>
          </View>
        </View>
      </View>

      {/* Offline Sync Banner Hub */}
      <View style={[styles.syncCard, pendingCount > 0 ? styles.syncCardPending : styles.syncCardClean]}>
        <View style={styles.syncCardContent}>
          <View style={styles.syncCardLeft}>
            <View style={[styles.syncIconContainer, { backgroundColor: pendingCount > 0 ? 'rgba(245, 158, 11, 0.15)' : 'rgba(16, 185, 129, 0.15)' }]}>
              <RefreshCw color={pendingCount > 0 ? '#f59e0b' : '#10b981'} size={20} />
            </View>
            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={styles.syncTitle}>
                {pendingCount > 0 ? `${pendingCount} Reports Waiting to Sync` : 'All Reports Synced'}
              </Text>
              <Text style={styles.syncSubtitle}>
                {pendingCount > 0
                  ? isOnline
                    ? 'Ready for cloud upload'
                    : 'Stored safely in local SQLite storage'
                  : 'Local database is fully updated'}
              </Text>
            </View>
          </View>

          {pendingCount > 0 && (
            <TouchableOpacity
              style={[styles.syncButton, !isOnline && styles.syncButtonDisabled]}
              onPress={handleManualSync}
              disabled={isSyncing || !isOnline}
            >
              {isSyncing ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.syncButtonText}>Sync Now</Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Field Inspection Metrics */}
      <View style={styles.metricsGrid}>
        <View style={[styles.metricCard, { borderLeftColor: '#38bdf8' }]}>
          <Text style={styles.metricVal}>{tasks.length}</Text>
          <Text style={styles.metricLabel}>Total Assigned</Text>
          <ClipboardList color="#38bdf8" size={18} style={styles.metricIcon} />
        </View>

        <View style={[styles.metricCard, { borderLeftColor: '#f59e0b' }]}>
          <Text style={styles.metricVal}>{pendingTasks.length}</Text>
          <Text style={styles.metricLabel}>Pending Action</Text>
          <Clock color="#f59e0b" size={18} style={styles.metricIcon} />
        </View>

        <View style={[styles.metricCard, { borderLeftColor: '#10b981' }]}>
          <Text style={styles.metricVal}>{completedTasks.length}</Text>
          <Text style={styles.metricLabel}>Inspected</Text>
          <CheckCircle2 color="#10b981" size={18} style={styles.metricIcon} />
        </View>

        <View style={[styles.metricCard, { borderLeftColor: '#ef4444' }]}>
          <Text style={styles.metricVal}>{highPriorityTasks.length}</Text>
          <Text style={styles.metricLabel}>Urgent Tasks</Text>
          <AlertTriangle color="#ef4444" size={18} style={styles.metricIcon} />
        </View>
      </View>

      {/* Quick Action Navigation */}
      <View style={styles.actionRow}>
        <TouchableOpacity
          style={styles.actionBtnPrimary}
          onPress={() => router.push('/(tabs)/tasks')}
          activeOpacity={0.8}
        >
          <CheckSquare color="#ffffff" size={18} />
          <Text style={styles.actionBtnPrimaryText} numberOfLines={1} ellipsizeMode="tail">
            View All Tasks
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionBtnSecondary}
          onPress={() => router.push('/(tabs)/reports')}
          activeOpacity={0.8}
        >
          <FileText color="#94a3b8" size={18} />
          <Text style={styles.actionBtnSecondaryText} numberOfLines={1} ellipsizeMode="tail">
            View My Reports
          </Text>
        </TouchableOpacity>
      </View>

      {/* Urgent Inspection Tasks List */}
      <View style={styles.sectionHeaderRow}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <ShieldAlert color="#f59e0b" size={18} />
          <Text style={styles.sectionTitle}>High Priority Inspections</Text>
        </View>
        <TouchableOpacity onPress={() => router.push('/(tabs)/tasks')}>
          <Text style={styles.seeAllText}>See all ({pendingTasks.length})</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#14b8a6" style={{ marginVertical: 30 }} />
      ) : pendingTasks.length === 0 ? (
        <View style={styles.emptyCard}>
          <CheckCircle2 color="#10b981" size={38} />
          <Text style={styles.emptyTitle}>All Caught Up!</Text>
          <Text style={styles.emptySub}>No pending inspection tasks assigned to you right now.</Text>
        </View>
      ) : (
        pendingTasks.slice(0, 5).map((task) => {
          const taskId = task._id || task.id;
          const isUrgent = task.priority === 'urgent' || task.priority === 'high';

          return (
            <TouchableOpacity
              key={taskId}
              style={[styles.taskItemCard, isUrgent && styles.taskItemUrgent]}
              onPress={() => router.push(`/tasks/${taskId}`)}
              activeOpacity={0.7}
            >
              <View style={styles.taskItemHeader}>
                <View style={{ flex: 1, marginRight: 10 }}>
                  <Text style={styles.taskItemTitle} numberOfLines={2}>
                    {task.title}
                  </Text>
                  <Text style={styles.taskItemDept}>{task.department || 'Infrastructure'}</Text>
                </View>
                <StatusBadge status={task.status} />
              </View>

              {task.location?.address && (
                <View style={styles.taskLocationRow}>
                  <MapPin color="#64748b" size={14} />
                  <Text style={styles.taskLocationText} numberOfLines={1}>
                    {task.location.address}
                  </Text>
                </View>
              )}

              <View style={styles.taskFooter}>
                <View style={styles.taskDateRow}>
                  <Calendar color="#64748b" size={13} />
                  <Text style={styles.taskDateText}>
                    Due: {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'Today'}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.inspectButton}
                  onPress={() => router.push(`/inspection/${taskId}`)}
                >
                  <Text style={styles.inspectButtonText}>Start Inspection</Text>
                  <ArrowRight color="#ffffff" size={14} />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          );
        })
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#070d1e',
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 90,
  },
  supervisorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0f223a',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#1e3a8a',
  },
  supervisorBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  supervisorBannerTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  supervisorBannerSub: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 2,
  },
  supervisorBannerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(56, 189, 248, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  supervisorBannerBtnText: {
    color: '#38bdf8',
    fontSize: 12,
    fontWeight: '600',
    marginRight: 4,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  headerLeft: {
    flex: 1,
  },
  headerRight: {
    alignItems: 'flex-end',
  },
  welcomeText: {
    fontSize: 13,
    color: '#14b8a6',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  userName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
    marginTop: 2,
  },
  userDept: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 2,
  },
  networkBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  badgeOnline: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  badgeOffline: {
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  networkText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 6,
  },
  syncCard: {
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
    borderWidth: 1,
  },
  syncCardPending: {
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    borderColor: '#f59e0b',
  },
  syncCardClean: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    borderColor: 'rgba(16, 185, 129, 0.25)',
  },
  syncCardContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  syncCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  syncIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  syncTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  syncSubtitle: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 2,
  },
  syncButton: {
    backgroundColor: '#f59e0b',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
    marginLeft: 10,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  syncButtonDisabled: {
    backgroundColor: '#475569',
  },
  syncButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  metricCard: {
    flex: 1,
    minWidth: '46%',
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 14,
    borderLeftWidth: 4,
    borderWidth: 1,
    borderColor: '#1e293b',
    position: 'relative',
  },
  metricVal: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '800',
  },
  metricLabel: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  metricIcon: {
    position: 'absolute',
    top: 14,
    right: 14,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  actionBtnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0d9488',
    paddingVertical: 12,
    paddingHorizontal: 12,
    minHeight: 48,
    borderRadius: 10,
    gap: 8,
  },
  actionBtnPrimaryText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  actionBtnSecondary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1e293b',
    paddingVertical: 12,
    paddingHorizontal: 12,
    minHeight: 48,
    borderRadius: 10,
    gap: 8,
  },
  actionBtnSecondaryText: {
    color: '#94a3b8',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#f8fafc',
    marginLeft: 8,
  },
  seeAllText: {
    color: '#14b8a6',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyCard: {
    backgroundColor: '#0f172a',
    borderRadius: 14,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
    marginTop: 8,
  },
  emptyTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 12,
  },
  emptySub: {
    color: '#64748b',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
  },
  taskItemCard: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  taskItemUrgent: {
    borderColor: 'rgba(245, 158, 11, 0.4)',
  },
  taskItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  taskItemTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
    marginBottom: 2,
  },
  taskItemDept: {
    color: '#64748b',
    fontSize: 12,
  },
  taskLocationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
  },
  taskLocationText: {
    color: '#94a3b8',
    fontSize: 12,
    flex: 1,
  },
  taskFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
    paddingTop: 10,
    gap: 8,
  },
  taskDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    flexShrink: 1,
  },
  taskDateText: {
    color: '#64748b',
    fontSize: 11,
  },
  inspectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#14b8a6',
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 40,
    borderRadius: 8,
    gap: 6,
  },
  inspectButtonText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
});
