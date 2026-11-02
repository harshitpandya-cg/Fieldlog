import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  FileText,
  Clock,
  CheckCircle,
  AlertTriangle,
  RefreshCw,
  Share2,
  Copy,
  MapPin,
  MessageSquare,
  AlertOctagon,
} from 'lucide-react-native';
import { getOfflineReports } from '../../src/database/sqlite';
import { useSyncStore } from '../../src/store/syncStore';
import { useNativeFeatures } from '../../src/hooks/useNativeFeatures';
import { LocalReport, SyncStatus } from '../../src/types';

export default function ReportsScreen() {
  const router = useRouter();
  const { isOnline, isSyncing, syncPendingReports, refreshPendingCount } = useSyncStore();
  const { copyToClipboard, shareInspectionReport } = useNativeFeatures();

  const [reports, setReports] = useState<LocalReport[]>([]);
  const [filterTab, setFilterTab] = useState<'all' | 'pending' | 'draft' | 'synced' | 'rejected'>('all');
  const [refreshing, setRefreshing] = useState(false);

  const loadReports = async () => {
    try {
      setRefreshing(true);
      const local = await getOfflineReports();
      setReports(local);
      await refreshPendingCount();
    } catch (err) {
      console.warn('[ReportsScreen] Error loading local reports:', err);
    } finally {
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [isSyncing]);

  const filteredReports = reports.filter((r) => {
    if (filterTab === 'pending') return r.syncStatus === 'pending_sync' || r.syncStatus === 'sync_failed';
    if (filterTab === 'draft') return r.reviewStatus === 'draft';
    if (filterTab === 'synced') return r.syncStatus === 'synced';
    if (filterTab === 'rejected') return r.reviewStatus === 'rejected';
    return true;
  });

  const getSyncBadge = (syncStatus: SyncStatus, reviewStatus: string) => {
    if (reviewStatus === 'rejected') {
      return { text: 'Needs Corrections', bg: '#fee2e2', color: '#b91c1c' };
    }
    if (reviewStatus === 'approved') {
      return { text: 'Approved', bg: '#d1fae5', color: '#047857' };
    }

    switch (syncStatus) {
      case 'pending_sync':
        return { text: 'Pending Sync', bg: '#ffedd5', color: '#c2410c' };
      case 'syncing':
        return { text: 'Syncing...', bg: '#ccfbf1', color: '#0f766e' };
      case 'sync_failed':
        return { text: 'Sync Retry Required', bg: '#fee2e2', color: '#b91c1c' };
      case 'synced':
        return { text: 'Synced with Cloud', bg: '#dbeafe', color: '#1d4ed8' };
      default:
        return { text: 'Draft Saved Locally', bg: '#f1f5f9', color: '#475569' };
    }
  };

  return (
    <View style={styles.container}>
      {/* Category Tabs Bar */}
      <View style={styles.tabsRow}>
        {[
          { key: 'all', label: 'All' },
          { key: 'pending', label: 'Pending Sync' },
          { key: 'draft', label: 'Drafts' },
          { key: 'synced', label: 'Synced' },
          { key: 'rejected', label: 'Corrections' },
        ].map((tab) => {
          const active = filterTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setFilterTab(tab.key as any)}
              style={[styles.tabButton, active && styles.tabButtonActive]}
            >
              <Text style={[styles.tabButtonText, active && styles.tabButtonTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Reports Feed */}
      <FlatList
        data={filteredReports}
        keyExtractor={(item) => item.clientReportId}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={loadReports} tintColor="#14b8a6" />
        }
        renderItem={({ item }) => {
          const badge = getSyncBadge(item.syncStatus, item.reviewStatus);

          return (
            <View style={styles.card}>
              {/* Header */}
              <View style={styles.cardHeader}>
                <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                  <Text style={[styles.badgeText, { color: badge.color }]}>{badge.text}</Text>
                </View>
                <Text style={styles.dateText}>
                  {new Date(item.inspectionDate).toLocaleDateString()}
                </Text>
              </View>

              <Text style={styles.taskTitle}>{item.taskTitle || 'Field Inspection'}</Text>

              <View style={styles.locationRow}>
                <MapPin size={13} color="#94a3b8" />
                <Text style={styles.locationText} numberOfLines={1}>
                  {item.location?.address || 'Field inspection coordinates'}
                </Text>
              </View>

              {/* Stats overview */}
              <View style={styles.statsRow}>
                <Text style={styles.statChip}>
                  {item.observations?.length || 0} Observations
                </Text>
                <Text style={styles.statChip}>
                  {item.checklist?.filter((c) => c.status === 'completed').length || 0} /{' '}
                  {item.checklist?.length || 0} Checklist
                </Text>
                {item.photoUrls && item.photoUrls.length > 0 && (
                  <Text style={styles.statChip}>{item.photoUrls.length} Photos</Text>
                )}
              </View>

              {/* Supervisor Feedback if rejected */}
              {item.supervisorFeedback && (
                <View style={styles.feedbackContainer}>
                  <AlertOctagon size={14} color="#b91c1c" style={{ marginTop: 2 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.feedbackTitle}>Supervisor Review Feedback:</Text>
                    <Text style={styles.feedbackBody}>{item.supervisorFeedback}</Text>
                  </View>
                </View>
              )}

              {/* Card Actions: Native Features 4 & 5 */}
              <View style={styles.cardActions}>
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => copyToClipboard(item.clientReportId, 'Report Client UUID')}
                >
                  <Copy size={13} color="#64748b" />
                  <Text style={styles.actionBtnText}>Copy ID</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => shareInspectionReport(item)}
                >
                  <Share2 size={13} color="#0d9488" />
                  <Text style={[styles.actionBtnText, { color: '#0d9488' }]}>Share Sheet</Text>
                </TouchableOpacity>

                {item.reviewStatus === 'rejected' && (
                  <TouchableOpacity
                    style={styles.correctBtn}
                    onPress={() => router.push(`/inspection/${item.taskId}`)}
                  >
                    <Text style={styles.correctBtnText}>Revise & Resubmit</Text>
                  </TouchableOpacity>
                )}

                {(item.syncStatus === 'pending_sync' || item.syncStatus === 'sync_failed') && (
                  <TouchableOpacity
                    style={styles.syncCardBtn}
                    onPress={() => syncPendingReports()}
                    disabled={isSyncing || !isOnline}
                  >
                    <RefreshCw size={13} color="#ffffff" />
                    <Text style={styles.syncCardBtnText}>Sync</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <FileText size={40} color="#cbd5e1" />
            <Text style={styles.emptyTitle}>No reports in this category</Text>
            <Text style={styles.emptySubtitle}>
              When you perform inspections in the field, completed records and drafts will appear here.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  tabsRow: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
    gap: 6,
  },
  tabButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
  },
  tabButtonActive: {
    backgroundColor: '#0d9488',
  },
  tabButtonText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748b',
  },
  tabButtonTextActive: {
    color: '#ffffff',
  },
  listContent: {
    padding: 16,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  dateText: {
    fontSize: 11,
    color: '#94a3b8',
  },
  taskTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 4,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 10,
  },
  locationText: {
    fontSize: 12,
    color: '#64748b',
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  statChip: {
    fontSize: 11,
    backgroundColor: '#f8fafc',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    color: '#475569',
  },
  feedbackContainer: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 8,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginBottom: 12,
  },
  feedbackTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#991b1b',
  },
  feedbackBody: {
    fontSize: 11,
    color: '#b91c1c',
    marginTop: 2,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  actionBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
  },
  correctBtn: {
    marginLeft: 'auto',
    backgroundColor: '#ef4444',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  correctBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
  },
  syncCardBtn: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#0d9488',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  syncCardBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    marginTop: 40,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
    marginTop: 10,
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#94a3b8',
    textAlign: 'center',
    marginTop: 4,
  },
});
