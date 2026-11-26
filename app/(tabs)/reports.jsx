import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Modal,
  Image,
  TextInput,
  ActivityIndicator,
  Dimensions,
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
  Eye,
  Check,
  X,
  Camera,
  ZoomIn,
  CheckCircle2,
  XCircle,
  MinusCircle,
  ShieldAlert,
  Activity,
  User,
  ChevronRight,
  Layers,
  Calendar,
  Send,
  UserCheck,
} from 'lucide-react-native';
import { getOfflineReports, updateReportReviewDecision } from '../../constants/sqlite';
import { mobileReportsApi, supervisorApi, API_BASE_URL } from '../../constants/api';
import { useSyncStore } from '../../hooks/useSync';
import { useAuthStore } from '../../hooks/useAuth';
import { useNotificationWatcher } from '../../hooks/useNotificationWatcher';
import { useNativeFeatures } from '../../hooks/useNativeFeatures';
import StatusBadge from '../../components/StatusBadge';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

/**
 * Normalizes photo URIs so remote, relative (/uploads), and local (file://) paths display seamlessly
 */
function resolvePhotoUri(uri) {
  if (!uri) return null;
  if (uri.startsWith('http://') || uri.startsWith('https://') || uri.startsWith('file://')) {
    return uri;
  }
  if (uri.startsWith('/')) {
    const baseHost = API_BASE_URL.replace(/\/api\/v1\/?$/, '');
    return `${baseHost}${uri}`;
  }
  return uri;
}

export default function ReportsScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { isOnline, isSyncing, syncPendingReports, refreshPendingCount } = useSyncStore();
  const { copyToClipboard, shareInspectionReport } = useNativeFeatures();

  const isSupervisor = user?.role === 'supervisor';

  // State for Inspector
  const [inspectorReports, setInspectorReports] = useState([]);
  const [inspectorFilterTab, setInspectorFilterTab] = useState('all');

  // State for Supervisor (Command Monitor)
  const [supervisorReports, setSupervisorReports] = useState([]);
  const [supervisorTasks, setSupervisorTasks] = useState([]);
  const [supervisorFilterTab, setSupervisorFilterTab] = useState('all'); // 'all' | 'pending' | 'working' | 'completed' | 'rejected'

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Detail Modal State
  const [selectedReport, setSelectedReport] = useState(null);
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [reviewFeedbackInput, setReviewFeedbackInput] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Fullscreen Photo Modal
  const [fullscreenImageUri, setFullscreenImageUri] = useState(null);
  const [fullscreenModalVisible, setFullscreenModalVisible] = useState(false);

  // Load Inspector Data
  const loadInspectorReports = async () => {
    try {
      if (isOnline) {
        try {
          const res = await mobileReportsApi.getMyReports();
          if (res?.data?.reports) {
            for (const r of res.data.reports) {
              await updateReportReviewDecision(
                r.clientReportId || r.taskId?._id || r.taskId,
                r.reviewStatus,
                r.supervisorFeedback || ''
              );
            }
          }
        } catch (_) {}
      }

      const local = await getOfflineReports();
      setInspectorReports(local || []);
      await refreshPendingCount();
    } catch (err) {
      console.warn('[ReportsScreen] Error loading inspector reports:', err);
    }
  };

  // Load Supervisor (Command Monitor) Data
  const loadSupervisorReports = async () => {
    if (!isOnline) {
      setLoading(false);
      return;
    }
    try {
      const [reportsRes, tasksRes] = await Promise.allSettled([
        supervisorApi.getAllReports(),
        supervisorApi.getAllTasks(),
      ]);

      if (reportsRes.status === 'fulfilled' && reportsRes.value?.data?.reports) {
        setSupervisorReports(reportsRes.value.data.reports);
      }
      if (tasksRes.status === 'fulfilled' && tasksRes.value?.data?.tasks) {
        setSupervisorTasks(tasksRes.value.data.tasks);
      }
    } catch (err) {
      console.warn('[ReportsScreen] Error loading supervisor reports:', err);
    }
  };

  const loadData = async () => {
    setRefreshing(true);
    if (isSupervisor) {
      await loadSupervisorReports();
    } else {
      await loadInspectorReports();
    }
    setLoading(false);
    setRefreshing(false);
  };

  // Live real-time notification listener
  useNotificationWatcher({
    onNewNotification: () => {
      loadData();
    },
    intervalMs: 3500,
  });

  useEffect(() => {
    loadData();

    if (!isOnline) return;
    const timer = setInterval(() => {
      loadData();
    }, 6000);

    return () => clearInterval(timer);
  }, [isSupervisor, isOnline]);

  const onRefresh = () => {
    loadData();
  };

  // Open Full Inspection Report Details Modal
  const handleOpenReportDetails = (report) => {
    setSelectedReport(report);
    setReviewFeedbackInput(report.supervisorFeedback || '');
    setReportModalVisible(true);
  };

  // Open Full-Screen Image Viewer
  const handleOpenFullscreenImage = (uri) => {
    if (!uri) return;
    setFullscreenImageUri(resolvePhotoUri(uri));
    setFullscreenModalVisible(true);
  };

  // Supervisor Review Action (Approve / Reject)
  const handleReviewReport = async (reportId, status, customFeedback = '') => {
    if (!isSupervisor) {
      Alert.alert(
        'RBAC Permission Denied',
        'Only authorized supervisors can verify inspection reports.'
      );
      return;
    }

    try {
      setSubmittingReview(true);
      const feedback =
        customFeedback.trim() ||
        reviewFeedbackInput.trim() ||
        (status === 'approved'
          ? 'Verified and approved by operations supervisor.'
          : 'Please re-verify defect measurements and update observations.');

      const res = await supervisorApi.reviewReport(reportId, status, feedback);
      if (res.data?.success) {
        Alert.alert(
          status === 'approved' ? 'Report Certified & Approved' : 'Revisions Requested',
          status === 'approved'
            ? 'The inspection report has been verified and moved to Completed Reports History.'
            : 'Revision feedback has been transmitted to the field inspector.'
        );

        setReportModalVisible(false);
        setSelectedReport(null);
        setReviewFeedbackInput('');

        // Reload data so it immediately reflects under 'completed'
        await loadSupervisorReports();
      }
    } catch (err) {
      Alert.alert('Review Failed', err.response?.data?.message || 'Unable to update report status.');
    } finally {
      setSubmittingReview(false);
    }
  };

  // =========================================================================
  // SUPERVISOR (COMMAND MONITOR) VIEW
  // =========================================================================
  if (isSupervisor) {
    const pendingReports = supervisorReports.filter((r) => r.reviewStatus === 'submitted');
    const completedReports = supervisorReports.filter((r) => r.reviewStatus === 'approved');
    const workingTasks = supervisorTasks.filter((t) =>
      ['assigned', 'accepted', 'in_progress'].includes(t.status)
    );
    const rejectedReports = supervisorReports.filter((r) => r.reviewStatus === 'rejected');

    // Filter logic for Supervisor
    let displayedItems = [];
    if (supervisorFilterTab === 'pending') {
      displayedItems = pendingReports.map((r) => ({ type: 'report', data: r }));
    } else if (supervisorFilterTab === 'working') {
      displayedItems = workingTasks.map((t) => ({ type: 'task', data: t }));
    } else if (supervisorFilterTab === 'completed') {
      displayedItems = completedReports.map((r) => ({ type: 'report', data: r }));
    } else if (supervisorFilterTab === 'rejected') {
      displayedItems = rejectedReports.map((r) => ({ type: 'report', data: r }));
    } else {
      // 'all': combine all reports and working tasks
      displayedItems = [
        ...supervisorReports.map((r) => ({ type: 'report', data: r })),
        ...workingTasks.map((t) => ({ type: 'task', data: t })),
      ];
    }

    return (
      <View style={styles.supContainer}>
        {/* Header Summary Banner */}
        <View style={styles.supHeaderBanner}>
          <View style={styles.supHeaderRow}>
            <View>
              <Text style={styles.supHeaderTitle}>Command Reports Center</Text>
              <Text style={styles.supHeaderSub}>
                Operational History & Inspection Evidence Archive
              </Text>
            </View>
            <TouchableOpacity
              style={styles.supRefreshBtn}
              onPress={onRefresh}
              activeOpacity={0.8}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Refresh reports list"
            >
              <RefreshCw size={16} color="#14b8a6" />
            </TouchableOpacity>
          </View>

          {/* Quick Metrics KPI Bar */}
          <View style={styles.supKpiBar}>
            <TouchableOpacity
              style={[
                styles.supKpiChip,
                supervisorFilterTab === 'pending' && styles.supKpiChipActive,
              ]}
              onPress={() => setSupervisorFilterTab('pending')}
              activeOpacity={0.8}
            >
              <Text style={styles.supKpiNumber}>{pendingReports.length}</Text>
              <Text style={styles.supKpiLabel}>Pending Review</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.supKpiChip,
                supervisorFilterTab === 'working' && styles.supKpiChipActive,
              ]}
              onPress={() => setSupervisorFilterTab('working')}
              activeOpacity={0.8}
            >
              <Text style={[styles.supKpiNumber, { color: '#38bdf8' }]}>
                {workingTasks.length}
              </Text>
              <Text style={styles.supKpiLabel}>Working Currently</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.supKpiChip,
                supervisorFilterTab === 'completed' && styles.supKpiChipActive,
              ]}
              onPress={() => setSupervisorFilterTab('completed')}
              activeOpacity={0.8}
            >
              <Text style={[styles.supKpiNumber, { color: '#10b981' }]}>
                {completedReports.length}
              </Text>
              <Text style={styles.supKpiLabel}>Completed History</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Tab Filters */}
        <View style={styles.supTabsScroll}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.supTabsContent}>
            {[
              { key: 'all', label: `All History (${supervisorReports.length + workingTasks.length})` },
              { key: 'pending', label: `Pending (${pendingReports.length})` },
              { key: 'working', label: `Working Currently (${workingTasks.length})` },
              { key: 'completed', label: `Completed (${completedReports.length})` },
              { key: 'rejected', label: `Revisions (${rejectedReports.length})` },
            ].map((tab) => {
              const active = supervisorFilterTab === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  onPress={() => setSupervisorFilterTab(tab.key)}
                  style={[styles.supTabPill, active && styles.supTabPillActive]}
                  activeOpacity={0.8}
                  accessible={true}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={tab.label}
                >
                  <Text style={[styles.supTabPillText, active && styles.supTabPillTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Reports / Tasks List */}
        <FlatList
          data={displayedItems}
          keyExtractor={(item) =>
            item.type === 'report'
              ? item.data._id || item.data.id || item.data.clientReportId
              : `task-${item.data._id || item.data.id}`
          }
          contentContainerStyle={styles.supListContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#14b8a6" />
          }
          renderItem={({ item }) => {
            // Render Working Task
            if (item.type === 'task') {
              const task = item.data;
              return (
                <View
                  style={styles.supTaskCard}
                  accessible={true}
                  accessibilityRole="summary"
                  accessibilityLabel={`Working task: ${task.title}, assigned to ${task.assignedTo?.name || 'Inspector'}, status: in progress`}
                >
                  <View style={styles.supCardHeader}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={styles.supTaskTitle} numberOfLines={2}>
                        {task.title}
                      </Text>
                      <Text style={styles.supInspectorName}>
                        Inspector: {task.assignedTo?.name || 'Field Inspector'} •{' '}
                        {task.assignedTo?.department || 'Operations'}
                      </Text>
                    </View>
                    <StatusBadge status="high" label="WORKING CURRENTLY" />
                  </View>

                  <View style={styles.supMetaRow}>
                    <MapPin size={13} color="#94a3b8" />
                    <Text style={styles.supMetaText} numberOfLines={1}>
                      {task.location?.address || 'Site inspection location'}
                    </Text>
                  </View>

                  <View style={styles.supMetaRow}>
                    <Clock size={13} color="#94a3b8" />
                    <Text style={styles.supMetaText}>
                      Deadline: {new Date(task.deadline).toLocaleDateString()} • Priority:{' '}
                      {(task.priority || 'medium').toUpperCase()}
                    </Text>
                  </View>

                  <View style={styles.supWorkingNoticeBox}>
                    <Activity size={14} color="#38bdf8" />
                    <Text style={styles.supWorkingNoticeText}>
                      On-site inspection currently in progress by {task.assignedTo?.name || 'Inspector'}.
                    </Text>
                  </View>
                </View>
              );
            }

            // Render Report
            const report = item.data;
            const allPhotos = [
              ...(report.photoUrls || []),
              ...(report.observations?.flatMap((o) => o.photos || []) || []),
            ];
            const uniquePhotos = [...new Set(allPhotos)];
            const isApproved = report.reviewStatus === 'approved';
            const isPending = report.reviewStatus === 'submitted';
            const isRejected = report.reviewStatus === 'rejected';

            return (
              <View
                style={[
                  styles.supReportCard,
                  isApproved && styles.supReportCardCompleted,
                  isPending && styles.supReportCardPending,
                ]}
                accessible={true}
                accessibilityRole="summary"
                accessibilityLabel={`Report for ${report.taskId?.title || 'Inspection'}, status: ${report.reviewStatus}, inspector: ${report.inspectorId?.name || 'Field Inspector'}`}
              >
                {/* Header */}
                <View style={styles.supCardHeader}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.supTaskTitle} numberOfLines={2}>
                      {report.taskId?.title || 'Infrastructure Field Inspection'}
                    </Text>
                    <Text style={styles.supInspectorName}>
                      Inspector: {report.inspectorId?.name || 'Field Inspector'} •{' '}
                      {report.inspectorId?.department || 'Operations'}
                    </Text>
                  </View>
                  <StatusBadge
                    status={
                      isApproved
                        ? 'completed'
                        : isRejected
                        ? 'rejected'
                        : 'high'
                    }
                    label={
                      isApproved
                        ? 'COMPLETED & VERIFIED'
                        : isRejected
                        ? 'NEEDS REVISION'
                        : 'PENDING VERIFICATION'
                    }
                  />
                </View>

                {/* Location row */}
                <View style={styles.supMetaRow}>
                  <MapPin size={13} color="#94a3b8" />
                  <Text style={styles.supMetaText} numberOfLines={1}>
                    {report.location?.address || 'Site Inspection Coordinates'}
                  </Text>
                </View>

                {/* Date row */}
                <View style={styles.supMetaRow}>
                  <Calendar size={13} color="#94a3b8" />
                  <Text style={styles.supMetaText}>
                    Date:{' '}
                    {report.inspectionDate
                      ? new Date(report.inspectionDate).toLocaleDateString()
                      : 'Recent Inspection'}{' '}
                    {isApproved && report.reviewedAt ? `• Approved: ${new Date(report.reviewedAt).toLocaleDateString()}` : ''}
                  </Text>
                </View>

                {/* Stats chips */}
                <View style={styles.supStatsRow}>
                  <Text style={styles.supStatChip}>
                    Observations: {report.observations?.length || 0}
                  </Text>
                  <Text style={styles.supStatChip}>
                    Checklist:{' '}
                    {report.checklist?.filter((c) => c.status === 'pass' || c.status === 'completed').length || 0}{' '}
                    Passed
                  </Text>
                  <Text style={[styles.supStatChip, uniquePhotos.length > 0 && styles.supStatChipHighlight]}>
                    📷 Photos: {uniquePhotos.length}
                  </Text>
                </View>

                {/* Photo Previews */}
                {uniquePhotos.length > 0 && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.supPhotoStrip}
                    accessible={true}
                    accessibilityLabel="Inspection photographic evidence"
                  >
                    {uniquePhotos.slice(0, 4).map((pUrl, pIdx) => {
                      const fullUri = resolvePhotoUri(pUrl);
                      return (
                        <TouchableOpacity
                          key={pIdx}
                          style={styles.supPhotoThumb}
                          onPress={() => handleOpenFullscreenImage(fullUri)}
                          accessible={true}
                          accessibilityRole="image"
                          accessibilityLabel={`Inspection photo ${pIdx + 1}. Tap to view high-resolution.`}
                        >
                          <Image source={{ uri: fullUri }} style={styles.supPhotoImg} resizeMode="cover" />
                          <View style={styles.supThumbZoom}>
                            <ZoomIn size={12} color="#ffffff" />
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                    {uniquePhotos.length > 4 && (
                      <TouchableOpacity
                        style={styles.supPhotoMore}
                        onPress={() => handleOpenReportDetails(report)}
                      >
                        <Text style={styles.supPhotoMoreText}>+{uniquePhotos.length - 4} More</Text>
                      </TouchableOpacity>
                    )}
                  </ScrollView>
                )}

                {/* Supervisor Feedback if present */}
                {report.supervisorFeedback ? (
                  <View style={[styles.supFeedbackBox, isApproved && styles.supFeedbackBoxApproved]}>
                    <Text style={styles.supFeedbackTitle}>
                      {isApproved ? 'Supervisor Certification Remarks:' : 'Supervisor Revision Directive:'}
                    </Text>
                    <Text style={styles.supFeedbackBody}>{report.supervisorFeedback}</Text>
                  </View>
                ) : null}

                {/* Action Buttons */}
                <View style={styles.supActionRow}>
                  <TouchableOpacity
                    style={[
                      styles.supInspectBtn,
                      isApproved && styles.supInspectBtnCompleted,
                    ]}
                    onPress={() => handleOpenReportDetails(report)}
                    activeOpacity={0.85}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={
                      isApproved
                        ? 'Inspect full completed report details'
                        : 'Inspect and review report'
                    }
                  >
                    <Eye size={15} color="#ffffff" style={{ marginRight: 6 }} />
                    <Text style={styles.supInspectBtnText} numberOfLines={1} ellipsizeMode="tail">
                      {isApproved
                        ? 'Inspect Full Details'
                        : isPending
                        ? 'Inspect & Review'
                        : 'Inspect Details'}
                    </Text>
                  </TouchableOpacity>

                  {/* Quick Approve / Reject for Pending */}
                  {isPending && (
                    <View style={styles.supQuickActions}>
                      <TouchableOpacity
                        style={styles.supQuickApproveBtn}
                        onPress={() => handleReviewReport(report._id || report.id, 'approved')}
                        activeOpacity={0.85}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel="Quick approve this report"
                      >
                        <Check size={16} color="#ffffff" />
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.supQuickRejectBtn}
                        onPress={() => handleOpenReportDetails(report)}
                        activeOpacity={0.85}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel="Request revisions"
                      >
                        <X size={16} color="#f87171" />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.supEmptyBox} accessible={true} accessibilityLabel="No reports in this category">
              <CheckCircle2 size={42} color="#10b981" style={{ marginBottom: 10 }} />
              <Text style={styles.supEmptyTitle}>No Reports in this Category</Text>
              <Text style={styles.supEmptySub}>
                {supervisorFilterTab === 'pending'
                  ? 'All submitted inspection reports have been verified.'
                  : supervisorFilterTab === 'working'
                  ? 'No field inspections are currently in progress.'
                  : supervisorFilterTab === 'completed'
                  ? 'Completed and verified inspection reports will appear here.'
                  : 'No inspection reports match the current filter.'}
              </Text>
            </View>
          }
        />

        {/* ========================================================================= */}
        {/* MODAL 1: FULL REPORT DETAILS & EVIDENCE INSPECTION (COMMAND MONITOR)      */}
        {/* ========================================================================= */}
        <Modal
          visible={reportModalVisible}
          animationType="slide"
          transparent
          onRequestClose={() => setReportModalVisible(false)}
          accessibilityViewIsModal={true}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              {/* Header */}
              <View style={styles.modalHeader}>
                <View style={{ flex: 1, marginRight: 10 }}>
                  <Text style={styles.modalTitle} accessibilityRole="header">
                    {selectedReport?.taskId?.title || 'Inspection Report Verification'}
                  </Text>
                  <Text style={styles.modalSubtitle}>
                    Submitted by {selectedReport?.inspectorId?.name || 'Field Inspector'} •{' '}
                    {selectedReport?.inspectionDate
                      ? new Date(selectedReport.inspectionDate).toLocaleDateString()
                      : 'Recent Inspection'}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setReportModalVisible(false)}
                  activeOpacity={0.8}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Close report details"
                  style={styles.modalCloseBtn}
                >
                  <X size={22} color="#94a3b8" />
                </TouchableOpacity>
              </View>

              <ScrollView
                style={{ maxHeight: 520 }}
                contentContainerStyle={{ paddingBottom: 24 }}
                showsVerticalScrollIndicator={false}
              >
                {selectedReport && (
                  <>
                    {/* Status & Review Info Banner */}
                    <View style={styles.reportDetailBanner}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Text style={styles.reportDetailBannerLabel}>REVIEW STATUS</Text>
                        <StatusBadge
                          status={
                            selectedReport.reviewStatus === 'approved'
                              ? 'completed'
                              : selectedReport.reviewStatus === 'rejected'
                              ? 'rejected'
                              : 'high'
                          }
                          label={
                            selectedReport.reviewStatus === 'approved'
                              ? 'CERTIFIED & APPROVED'
                              : selectedReport.reviewStatus === 'rejected'
                              ? 'REVISION REQUESTED'
                              : 'AWAITING YOUR VERIFICATION'
                          }
                        />
                      </View>
                      <Text style={styles.reportDetailIdText}>
                        Client UUID: {selectedReport.clientReportId || selectedReport._id}
                      </Text>
                    </View>

                    {/* Geotagged Site Location Card */}
                    <View style={styles.detailSectionCard}>
                      <View style={styles.detailSectionTitleRow}>
                        <MapPin size={16} color="#14b8a6" />
                        <Text style={styles.detailSectionTitle}>Verified Geotagged Location</Text>
                      </View>
                      <Text style={styles.detailLocationAddress}>
                        {selectedReport.location?.address || 'Site inspection coordinates recorded'}
                      </Text>
                      {selectedReport.location?.coordinates && (
                        <Text style={styles.detailLocationCoords}>
                          Coordinates: {selectedReport.location.coordinates[1]?.toFixed(5)}° N,{' '}
                          {selectedReport.location.coordinates[0]?.toFixed(5)}° E
                        </Text>
                      )}
                    </View>

                    {/* Photographic Evidence Gallery */}
                    {(() => {
                      const photos = [
                        ...(selectedReport.photoUrls || []),
                        ...(selectedReport.observations?.flatMap((o) => o.photos || []) || []),
                      ];
                      const uniquePhotos = [...new Set(photos)];

                      return (
                        <View style={styles.detailSectionCard}>
                          <View style={styles.detailSectionTitleRow}>
                            <Camera size={16} color="#38bdf8" />
                            <Text style={styles.detailSectionTitle}>
                              Attached Photographic Evidence ({uniquePhotos.length})
                            </Text>
                          </View>
                          <Text style={styles.detailSectionSubtitle}>
                            Tap any photo to examine defect details in full-screen high resolution.
                          </Text>

                          {uniquePhotos.length === 0 ? (
                            <View style={styles.noPhotosBox}>
                              <Camera size={24} color="#64748b" style={{ marginBottom: 6 }} />
                              <Text style={styles.noPhotosText}>No photographic evidence attached</Text>
                            </View>
                          ) : (
                            <View style={styles.photoGrid}>
                              {uniquePhotos.map((imgUri, index) => {
                                const resolved = resolvePhotoUri(imgUri);
                                return (
                                  <TouchableOpacity
                                    key={index}
                                    style={styles.photoGridItem}
                                    onPress={() => handleOpenFullscreenImage(resolved)}
                                    activeOpacity={0.85}
                                    accessible={true}
                                    accessibilityRole="image"
                                    accessibilityLabel={`Inspection Evidence Photo ${index + 1}. Tap to zoom.`}
                                  >
                                    <Image source={{ uri: resolved }} style={styles.photoGridImage} resizeMode="cover" />
                                    <View style={styles.photoGridOverlay}>
                                      <ZoomIn size={14} color="#ffffff" />
                                      <Text style={styles.photoGridIndex}>#{index + 1}</Text>
                                    </View>
                                  </TouchableOpacity>
                                );
                              })}
                            </View>
                          )}
                        </View>
                      );
                    })()}

                    {/* Field Observations & Defects */}
                    <View style={styles.detailSectionCard}>
                      <View style={styles.detailSectionTitleRow}>
                        <AlertTriangle size={16} color="#f59e0b" />
                        <Text style={styles.detailSectionTitle}>
                          Field Observations ({selectedReport.observations?.length || 0})
                        </Text>
                      </View>

                      {(!selectedReport.observations || selectedReport.observations.length === 0) ? (
                        <Text style={styles.noContentText}>No specific defect observations recorded.</Text>
                      ) : (
                        selectedReport.observations.map((obs, obsIdx) => (
                          <View key={obsIdx} style={styles.observationItemCard}>
                            <View style={styles.obsItemHeader}>
                              <View style={{ flex: 1, marginRight: 6 }}>
                                <Text style={styles.obsItemTitle}>
                                  {obs.title || `Observation #${obsIdx + 1}`}
                                </Text>
                                <Text style={styles.obsItemCategory}>Category: {obs.category || 'General Defect'}</Text>
                              </View>
                              <StatusBadge
                                status={obs.severity || 'medium'}
                                label={(obs.severity || 'MEDIUM').toUpperCase()}
                              />
                            </View>

                            {obs.condition && (
                              <Text style={styles.obsConditionTag}>Observed Condition: {obs.condition}</Text>
                            )}

                            {obs.description ? (
                              <Text style={styles.obsDescriptionText}>{obs.description}</Text>
                            ) : null}

                            {/* Attached observation photos */}
                            {obs.photos && obs.photos.length > 0 && (
                              <View style={styles.obsPhotoRow}>
                                {obs.photos.map((opUri, opIdx) => {
                                  const resolved = resolvePhotoUri(opUri);
                                  return (
                                    <TouchableOpacity
                                      key={opIdx}
                                      style={styles.obsPhotoThumb}
                                      onPress={() => handleOpenFullscreenImage(resolved)}
                                      activeOpacity={0.85}
                                      accessible={true}
                                      accessibilityRole="image"
                                      accessibilityLabel={`Observation photo ${opIdx + 1}. Tap to enlarge.`}
                                    >
                                      <Image source={{ uri: resolved }} style={styles.obsPhotoImage} />
                                      <View style={styles.obsPhotoBadge}>
                                        <ZoomIn size={10} color="#ffffff" />
                                      </View>
                                    </TouchableOpacity>
                                  );
                                })}
                              </View>
                            )}
                          </View>
                        ))
                      )}
                    </View>

                    {/* Field Checklist Verification */}
                    <View style={styles.detailSectionCard}>
                      <View style={styles.detailSectionTitleRow}>
                        <CheckCircle size={16} color="#10b981" />
                        <Text style={styles.detailSectionTitle}>
                          Inspection Checklist ({selectedReport.checklist?.length || 0} Items)
                        </Text>
                      </View>

                      {(!selectedReport.checklist || selectedReport.checklist.length === 0) ? (
                        <Text style={styles.noContentText}>No checklist entries submitted.</Text>
                      ) : (
                        selectedReport.checklist.map((chk, chkIdx) => {
                          const passed = chk.status === 'pass' || chk.status === 'completed';
                          const failed = chk.status === 'fail' || chk.status === 'needs_attention';
                          return (
                            <View key={chkIdx} style={styles.checklistRow}>
                              {passed ? (
                                <CheckCircle2 size={16} color="#10b981" />
                              ) : failed ? (
                                <XCircle size={16} color="#ef4444" />
                              ) : (
                                <MinusCircle size={16} color="#94a3b8" />
                              )}
                              <View style={{ flex: 1, marginLeft: 8 }}>
                                <Text style={[styles.checklistTitle, passed && { color: '#ffffff' }]}>
                                  {chk.title || chk.text}
                                </Text>
                                {chk.notes ? (
                                  <Text style={styles.checklistNotes}>Notes: {chk.notes}</Text>
                                ) : null}
                              </View>
                              <Text
                                style={[
                                  styles.checklistStatusPill,
                                  passed ? styles.pillPassed : failed ? styles.pillFailed : styles.pillSkipped,
                                ]}
                              >
                                {passed ? 'PASSED' : failed ? 'FAILED' : 'SKIPPED'}
                              </Text>
                            </View>
                          );
                        })
                      )}
                    </View>

                    {/* Supervisor Certification & Decision Section */}
                    <View style={styles.detailSectionCard}>
                      <View style={styles.detailSectionTitleRow}>
                        <MessageSquare size={16} color="#38bdf8" />
                        <Text style={styles.detailSectionTitle}>Supervisor Certification & Feedback</Text>
                      </View>

                      {selectedReport.reviewStatus === 'approved' ? (
                        <View style={styles.approvedCertifiedCard}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                            <CheckCircle2 size={18} color="#10b981" />
                            <Text style={styles.approvedCertifiedTitle}>Certified & Approved in Operations</Text>
                          </View>
                          <Text style={styles.approvedCertifiedDate}>
                            Approved on:{' '}
                            {selectedReport.reviewedAt
                              ? new Date(selectedReport.reviewedAt).toLocaleString()
                              : 'Verified'}
                          </Text>
                          {selectedReport.supervisorFeedback ? (
                            <View style={styles.approvedFeedbackBox}>
                              <Text style={styles.approvedFeedbackLabel}>Approval Remarks:</Text>
                              <Text style={styles.approvedFeedbackText}>{selectedReport.supervisorFeedback}</Text>
                            </View>
                          ) : null}
                          <Text style={styles.approvedNoticeNote}>
                            This inspection report is permanently archived in Completed Reports History. All evidence and observations remain available for operational compliance and audits.
                          </Text>
                        </View>
                      ) : (
                        <>
                          {selectedReport.supervisorFeedback ? (
                            <View style={styles.existingFeedbackBox}>
                              <Text style={styles.existingFeedbackTitle}>Previous Supervisor Decision Feedback:</Text>
                              <Text style={styles.existingFeedbackText}>{selectedReport.supervisorFeedback}</Text>
                            </View>
                          ) : null}

                          <Text style={styles.feedbackInputLabel}>
                            Review Feedback / Directives to Field Inspector:
                          </Text>
                          <TextInput
                            style={styles.feedbackTextInput}
                            placeholder="e.g. Verified structural measurements. Pavement core sample approved."
                            placeholderTextColor="#64748b"
                            value={reviewFeedbackInput}
                            onChangeText={setReviewFeedbackInput}
                            multiline
                            accessible={true}
                            accessibilityLabel="Supervisor feedback and instructions"
                          />

                          {/* Vertical Stack Action Buttons (Full Width - Prevents button text truncation/overflow) */}
                          <View style={styles.modalActionButtonsCol}>
                            <TouchableOpacity
                              style={[styles.modalApproveButtonFull, submittingReview && { opacity: 0.6 }]}
                              onPress={() =>
                                handleReviewReport(selectedReport._id || selectedReport.id, 'approved')
                              }
                              disabled={submittingReview}
                              activeOpacity={0.85}
                              accessible={true}
                              accessibilityRole="button"
                              accessibilityLabel="Approve and certify this inspection report"
                            >
                              {submittingReview ? (
                                <ActivityIndicator size="small" color="#ffffff" />
                              ) : (
                                <>
                                  <Check size={18} color="#ffffff" style={{ marginRight: 8 }} />
                                  <Text style={styles.modalApproveButtonText} numberOfLines={1}>Approve & Move to Completed</Text>
                                </>
                              )}
                            </TouchableOpacity>

                            <TouchableOpacity
                              style={[styles.modalRejectButtonFull, submittingReview && { opacity: 0.6 }]}
                              onPress={() =>
                                handleReviewReport(selectedReport._id || selectedReport.id, 'rejected')
                              }
                              disabled={submittingReview}
                              activeOpacity={0.85}
                              accessible={true}
                              accessibilityRole="button"
                              accessibilityLabel="Request inspector revision"
                            >
                              <X size={18} color="#f87171" style={{ marginRight: 8 }} />
                              <Text style={styles.modalRejectButtonText} numberOfLines={1}>Request Inspector Revision</Text>
                            </TouchableOpacity>
                          </View>
                        </>
                      )}
                    </View>
                  </>
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* MODAL 2: Full-screen Image Viewer */}
        <Modal
          visible={fullscreenModalVisible}
          animationType="fade"
          transparent
          onRequestClose={() => setFullscreenModalVisible(false)}
          accessibilityViewIsModal={true}
        >
          <View style={styles.fullscreenOverlay}>
            <TouchableOpacity
              style={styles.fullscreenCloseBtn}
              onPress={() => setFullscreenModalVisible(false)}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Close high-resolution photo viewer"
            >
              <X size={26} color="#ffffff" />
            </TouchableOpacity>

            {fullscreenImageUri && (
              <View style={styles.fullscreenImageContainer}>
                <Image
                  source={{ uri: fullscreenImageUri }}
                  style={styles.fullscreenImage}
                  resizeMode="contain"
                  accessible={true}
                  accessibilityRole="image"
                  accessibilityLabel="High-resolution full-screen inspection photo"
                />
              </View>
            )}
          </View>
        </Modal>
      </View>
    );
  }

  // =========================================================================
  // FIELD INSPECTOR VIEW (Standard Field Execution & Sync)
  // =========================================================================
  const filteredInspectorReports = inspectorReports.filter((r) => {
    if (inspectorFilterTab === 'pending') return r.syncStatus === 'pending_sync' || r.syncStatus === 'sync_failed';
    if (inspectorFilterTab === 'draft') return r.reviewStatus === 'draft';
    if (inspectorFilterTab === 'synced') return r.syncStatus === 'synced';
    if (inspectorFilterTab === 'rejected') return r.reviewStatus === 'rejected';
    return true;
  });

  const getSyncBadge = (syncStatus, reviewStatus) => {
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
        return { text: 'Draft Saved Locally', bg: '#f1f5f9', color: '#334155' };
    }
  };

  return (
    <View style={styles.container}>
      {/* Category Tabs Bar */}
      <View style={styles.tabsRow} accessible={true} accessibilityRole="tablist">
        {[
          { key: 'all', label: 'All' },
          { key: 'pending', label: 'Pending Sync' },
          { key: 'draft', label: 'Drafts' },
          { key: 'synced', label: 'Synced' },
          { key: 'rejected', label: 'Corrections' },
        ].map((tab) => {
          const active = inspectorFilterTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setInspectorFilterTab(tab.key)}
              style={[styles.tabButton, active && styles.tabButtonActive]}
              accessible={true}
              accessibilityRole="tab"
              accessibilityLabel={`${tab.label} reports filter`}
              accessibilityState={{ selected: active }}
              activeOpacity={0.8}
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
        data={filteredInspectorReports}
        keyExtractor={(item) => item.clientReportId}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={loadData} tintColor="#14b8a6" />
        }
        renderItem={({ item }) => {
          const badge = getSyncBadge(item.syncStatus, item.reviewStatus);

          return (
            <View
              style={styles.card}
              accessible={true}
              accessibilityRole="summary"
              accessibilityLabel={`Inspection report for ${item.taskTitle || 'Field Inspection'}, Status: ${badge.text}`}
            >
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
                <MapPin size={14} color="#64748b" />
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
                  {item.checklist?.filter((c) => c.status === 'completed' || c.status === 'pass').length || 0} /{' '}
                  {item.checklist?.length || 0} Checklist
                </Text>
                {item.photoUrls && item.photoUrls.length > 0 && (
                  <Text style={[styles.statChip, styles.photoStatChip]}>
                    📷 {item.photoUrls.length} Photos
                  </Text>
                )}
              </View>

              {/* Supervisor Feedback if rejected */}
              {item.supervisorFeedback ? (
                <View style={styles.feedbackContainer}>
                  <AlertOctagon size={15} color="#b91c1c" style={{ marginTop: 2 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.feedbackTitle}>Supervisor Review Feedback:</Text>
                    <Text style={styles.feedbackBody}>{item.supervisorFeedback}</Text>
                  </View>
                </View>
              ) : null}

              {/* Card Actions */}
              <View style={styles.cardActions}>
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => copyToClipboard(item.clientReportId, 'Report Client UUID')}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Copy report UUID to clipboard"
                  activeOpacity={0.8}
                >
                  <Copy size={14} color="#334155" />
                  <Text style={styles.actionBtnText}>Copy ID</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => shareInspectionReport(item)}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel="Share inspection report summary"
                  activeOpacity={0.8}
                >
                  <Share2 size={14} color="#0f766e" />
                  <Text style={[styles.actionBtnText, { color: '#0f766e' }]}>Share Summary</Text>
                </TouchableOpacity>

                {item.reviewStatus === 'rejected' && (
                  <TouchableOpacity
                    style={styles.correctBtn}
                    onPress={() => router.push(`/inspection/${item.taskId}`)}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Revise and resubmit rejected inspection report"
                    activeOpacity={0.85}
                  >
                    <Text style={styles.correctBtnText}>Revise & Resubmit</Text>
                  </TouchableOpacity>
                )}

                {(item.syncStatus === 'pending_sync' || item.syncStatus === 'sync_failed') && (
                  <TouchableOpacity
                    style={styles.syncCardBtn}
                    onPress={() => syncPendingReports()}
                    disabled={isSyncing || !isOnline}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel="Sync this inspection report to server"
                    activeOpacity={0.85}
                  >
                    <RefreshCw size={14} color="#ffffff" />
                    <Text style={styles.syncCardBtnText}>Sync</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyContainer} accessible={true} accessibilityLabel="No inspection reports found in this category">
            <FileText size={44} color="#94a3b8" />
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
  // ==========================================
  // SUPERVISOR (COMMAND MONITOR) STYLES
  // ==========================================
  supContainer: {
    flex: 1,
    backgroundColor: '#0b1329',
  },
  supHeaderBanner: {
    backgroundColor: '#111d3d',
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  supHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  supHeaderTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  supHeaderSub: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 2,
  },
  supRefreshBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(20, 184, 166, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(20, 184, 166, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  supKpiBar: {
    flexDirection: 'row',
    gap: 8,
  },
  supKpiChip: {
    flex: 1,
    backgroundColor: '#0b1329',
    borderRadius: 10,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: '#1e293b',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 58,
  },
  supKpiChipActive: {
    borderColor: '#14b8a6',
    backgroundColor: 'rgba(20, 184, 166, 0.1)',
  },
  supKpiNumber: {
    color: '#f59e0b',
    fontSize: 16,
    fontWeight: '800',
  },
  supKpiLabel: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  supTabsScroll: {
    backgroundColor: '#0b1329',
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    paddingVertical: 10,
  },
  supTabsContent: {
    paddingHorizontal: 14,
    gap: 8,
  },
  supTabPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: '#111d3d',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  supTabPillActive: {
    backgroundColor: '#0d9488',
    borderColor: '#14b8a6',
  },
  supTabPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#94a3b8',
  },
  supTabPillTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  supListContent: {
    padding: 16,
    paddingBottom: 95,
  },
  supReportCard: {
    backgroundColor: '#111d3d',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  supReportCardPending: {
    borderColor: 'rgba(245, 158, 11, 0.4)',
  },
  supReportCardCompleted: {
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  supTaskCard: {
    backgroundColor: '#111d3d',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
  },
  supCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  supTaskTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  supInspectorName: {
    color: '#2dd4bf',
    fontSize: 12,
    marginTop: 2,
    fontWeight: '600',
  },
  supMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 6,
  },
  supMetaText: {
    color: '#94a3b8',
    fontSize: 12,
  },
  supWorkingNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    borderRadius: 8,
    padding: 10,
    marginTop: 6,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
  },
  supWorkingNoticeText: {
    color: '#38bdf8',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  supStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginVertical: 8,
  },
  supStatChip: {
    backgroundColor: '#0b1329',
    color: '#cbd5e1',
    fontSize: 11,
    fontWeight: '600',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  supStatChipHighlight: {
    borderColor: '#0284c7',
    color: '#38bdf8',
  },
  supPhotoStrip: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  supPhotoThumb: {
    width: 60,
    height: 60,
    borderRadius: 8,
    overflow: 'hidden',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#334155',
    position: 'relative',
  },
  supPhotoImg: {
    width: '100%',
    height: '100%',
  },
  supThumbZoom: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderRadius: 4,
    padding: 2,
  },
  supPhotoMore: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#0b1329',
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  supPhotoMoreText: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '700',
  },
  supFeedbackBox: {
    backgroundColor: '#0b1329',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#ef4444',
    marginBottom: 10,
  },
  supFeedbackBoxApproved: {
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  supFeedbackTitle: {
    color: '#f59e0b',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 2,
  },
  supFeedbackBody: {
    color: '#e2e8f0',
    fontSize: 12,
    lineHeight: 16,
  },
  supActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  supInspectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0284c7',
    paddingVertical: 11,
    paddingHorizontal: 8,
    borderRadius: 8,
    minHeight: 46,
    overflow: 'hidden',
  },
  supInspectBtnCompleted: {
    backgroundColor: '#059669',
  },
  supInspectBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  supQuickActions: {
    flexDirection: 'row',
    gap: 6,
  },
  supQuickApproveBtn: {
    backgroundColor: '#059669',
    width: 46,
    height: 46,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  supQuickRejectBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    width: 46,
    height: 46,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  supEmptyBox: {
    backgroundColor: '#111d3d',
    borderRadius: 14,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
    marginTop: 20,
  },
  supEmptyTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '700',
  },
  supEmptySub: {
    color: '#94a3b8',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },

  // Modal Common Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    padding: 16,
  },
  modalContent: {
    backgroundColor: '#111d3d',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
    paddingBottom: 12,
  },
  modalTitle: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 22,
  },
  modalSubtitle: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 3,
  },
  modalCloseBtn: {
    padding: 4,
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportDetailBanner: {
    backgroundColor: '#0b1329',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 14,
  },
  reportDetailBannerLabel: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  reportDetailIdText: {
    color: '#64748b',
    fontSize: 10,
    marginTop: 6,
  },
  detailSectionCard: {
    backgroundColor: '#0b1329',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 12,
  },
  detailSectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  detailSectionTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  detailSectionSubtitle: {
    color: '#94a3b8',
    fontSize: 11,
    marginBottom: 10,
  },
  detailLocationAddress: {
    color: '#e2e8f0',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 4,
  },
  detailLocationCoords: {
    color: '#14b8a6',
    fontSize: 11,
    marginTop: 2,
    fontWeight: '500',
  },
  noPhotosBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    backgroundColor: '#111d3d',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  noPhotosText: {
    color: '#64748b',
    fontSize: 12,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  photoGridItem: {
    width: (SCREEN_WIDTH - 84) / 3,
    height: (SCREEN_WIDTH - 84) / 3,
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#1e293b',
  },
  photoGridImage: {
    width: '100%',
    height: '100%',
  },
  photoGridOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.65)',
    paddingHorizontal: 4,
    paddingVertical: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  photoGridIndex: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '700',
  },
  observationItemCard: {
    backgroundColor: '#111d3d',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  obsItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  obsItemTitle: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  obsItemCategory: {
    color: '#94a3b8',
    fontSize: 11,
    marginTop: 1,
  },
  obsConditionTag: {
    color: '#f59e0b',
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  obsDescriptionText: {
    color: '#cbd5e1',
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 8,
  },
  obsPhotoRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  obsPhotoThumb: {
    width: 52,
    height: 52,
    borderRadius: 6,
    overflow: 'hidden',
    position: 'relative',
  },
  obsPhotoImage: {
    width: '100%',
    height: '100%',
  },
  obsPhotoBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 2,
    borderRadius: 3,
  },
  noContentText: {
    color: '#64748b',
    fontSize: 12,
    fontStyle: 'italic',
    paddingVertical: 6,
  },
  checklistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  checklistTitle: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '500',
  },
  checklistNotes: {
    color: '#94a3b8',
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 2,
  },
  checklistStatusPill: {
    fontSize: 9,
    fontWeight: '700',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  pillPassed: {
    color: '#10b981',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  pillFailed: {
    color: '#ef4444',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
  },
  pillSkipped: {
    color: '#94a3b8',
    backgroundColor: 'rgba(148, 163, 184, 0.1)',
  },
  approvedCertifiedCard: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  approvedCertifiedTitle: {
    color: '#10b981',
    fontSize: 14,
    fontWeight: '800',
  },
  approvedCertifiedDate: {
    color: '#94a3b8',
    fontSize: 11,
    marginBottom: 10,
  },
  approvedFeedbackBox: {
    backgroundColor: '#0b1329',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 10,
  },
  approvedFeedbackLabel: {
    color: '#2dd4bf',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 3,
  },
  approvedFeedbackText: {
    color: '#e2e8f0',
    fontSize: 12,
    lineHeight: 16,
  },
  approvedNoticeNote: {
    color: '#94a3b8',
    fontSize: 11,
    lineHeight: 15,
  },
  existingFeedbackBox: {
    backgroundColor: '#111d3d',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
    marginBottom: 10,
  },
  existingFeedbackTitle: {
    color: '#f59e0b',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 2,
  },
  existingFeedbackText: {
    color: '#e2e8f0',
    fontSize: 12,
  },
  feedbackInputLabel: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 6,
  },
  feedbackTextInput: {
    backgroundColor: '#111d3d',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#334155',
    color: '#ffffff',
    fontSize: 12,
    padding: 10,
    height: 64,
    textAlignVertical: 'top',
    marginBottom: 14,
  },
  modalActionButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  modalActionButtonsCol: {
    flexDirection: 'column',
    gap: 10,
  },
  modalApproveButtonFull: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#059669',
    borderRadius: 10,
    minHeight: 48,
    paddingHorizontal: 16,
    width: '100%',
  },
  modalRejectButtonFull: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: '#ef4444',
    borderRadius: 10,
    minHeight: 48,
    paddingHorizontal: 16,
    width: '100%',
  },
  modalApproveButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#059669',
    borderRadius: 10,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  modalApproveButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  modalRejectButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: '#ef4444',
    borderRadius: 10,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  modalRejectButtonText: {
    color: '#f87171',
    fontSize: 13,
    fontWeight: '700',
  },

  // Full-Screen Image Viewer Modal
  fullscreenOverlay: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullscreenCloseBtn: {
    position: 'absolute',
    top: 44,
    right: 20,
    zIndex: 99,
    backgroundColor: 'rgba(30, 41, 59, 0.8)',
    borderRadius: 24,
    padding: 8,
    minHeight: 48,
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullscreenImageContainer: {
    width: '100%',
    height: '80%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullscreenImage: {
    width: '100%',
    height: '100%',
  },

  // ==========================================
  // FIELD INSPECTOR STYLES
  // ==========================================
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
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    minHeight: 42,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabButtonActive: {
    backgroundColor: '#0d9488',
  },
  tabButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  tabButtonTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  listContent: {
    padding: 16,
    paddingBottom: 90,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  dateText: {
    fontSize: 12,
    color: '#64748b',
    fontWeight: '500',
  },
  taskTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0f172a',
    lineHeight: 20,
    marginBottom: 6,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 10,
  },
  locationText: {
    fontSize: 12,
    color: '#475569',
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  statChip: {
    fontSize: 11,
    fontWeight: '600',
    color: '#334155',
    backgroundColor: '#f1f5f9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  photoStatChip: {
    backgroundColor: '#e0f2fe',
    color: '#0369a1',
  },
  feedbackContainer: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  feedbackTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#991b1b',
  },
  feedbackBody: {
    fontSize: 11,
    color: '#b91c1c',
    marginTop: 2,
    lineHeight: 15,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#f1f5f9',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    minHeight: 44,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  correctBtn: {
    marginLeft: 'auto',
    backgroundColor: '#ef4444',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    minHeight: 44,
    justifyContent: 'center',
  },
  correctBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  syncCardBtn: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0d9488',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
    minHeight: 44,
  },
  syncCardBtnText: {
    fontSize: 12,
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
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
    marginTop: 10,
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#64748b',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 16,
  },
});
