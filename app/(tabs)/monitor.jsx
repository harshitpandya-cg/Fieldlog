import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
  Image,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  LayoutDashboard,
  Users,
  CheckCircle2,
  Clock,
  AlertTriangle,
  FileCheck,
  PlusCircle,
  X,
  Send,
  MapPin,
  Check,
  UserCheck,
  Wifi,
  WifiOff,
  ArrowRight,
  ClipboardList,
  Eye,
  Camera,
  XCircle,
  MinusCircle,
  ShieldAlert,
  Calendar,
  MessageSquare,
  ZoomIn,
  Activity,
} from 'lucide-react-native';
import { useAuthStore } from '../../hooks/useAuth';
import { useSyncStore } from '../../hooks/useSync';
import { useNotificationWatcher } from '../../hooks/useNotificationWatcher';
import { supervisorApi, API_BASE_URL } from '../../constants/api';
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

export default function MainMonitorScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { isOnline } = useSyncStore();

  const [allTasks, setAllTasks] = useState([]);
  const [allReports, setAllReports] = useState([]);
  const [allInspectors, setAllInspectors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filter tabs for reports section
  const [reportFilterTab, setReportFilterTab] = useState('pending'); // 'pending' | 'all'

  // Report Details Inspection Modal State
  const [selectedReport, setSelectedReport] = useState(null);
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [reviewFeedbackInput, setReviewFeedbackInput] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  // Full-Screen Image Viewer Modal State
  const [fullscreenImageUri, setFullscreenImageUri] = useState(null);
  const [fullscreenModalVisible, setFullscreenModalVisible] = useState(false);

  // New Task Dispatch Modal State
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskDescription, setNewTaskDescription] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState('general_maintenance');
  const [newTaskPriority, setNewTaskPriority] = useState('high');
  const [newTaskAddress, setNewTaskAddress] = useState('');
  const [selectedInspectorId, setSelectedInspectorId] = useState('');
  const [submittingTask, setSubmittingTask] = useState(false);

  const isSupervisor = user?.role === 'supervisor';

  const loadMonitorData = async () => {
    if (!isOnline) {
      setLoading(false);
      return;
    }
    try {
      const [tasksRes, reportsRes, inspectorsRes] = await Promise.allSettled([
        supervisorApi.getAllTasks(),
        supervisorApi.getAllReports(),
        supervisorApi.getAllInspectors(),
      ]);

      if (tasksRes.status === 'fulfilled' && tasksRes.value?.data?.tasks) {
        setAllTasks(tasksRes.value.data.tasks);
      }
      if (reportsRes.status === 'fulfilled' && reportsRes.value?.data?.reports) {
        setAllReports(reportsRes.value.data.reports);
      }
      if (inspectorsRes.status === 'fulfilled' && inspectorsRes.value?.data?.inspectors) {
        const inspectors = inspectorsRes.value.data.inspectors;
        setAllInspectors(inspectors);
        if (inspectors.length > 0 && !selectedInspectorId) {
          setSelectedInspectorId(inspectors[0]._id || inspectors[0].id);
        }
      }
    } catch (err) {
      console.warn('[MainMonitor] Error loading supervisor data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Live real-time notification watcher for instant submission alerts
  useNotificationWatcher({
    onNewNotification: () => {
      loadMonitorData();
    },
    intervalMs: 3500,
  });

  useEffect(() => {
    loadMonitorData();

    // Live continuous dashboard poll every 6s so submitted reports appear without manual swipe
    if (!isOnline) return;
    const liveTimer = setInterval(() => {
      loadMonitorData();
    }, 6000);

    return () => clearInterval(liveTimer);
  }, [isOnline]);

  const onRefresh = () => {
    setRefreshing(true);
    loadMonitorData();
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
        'Your account does not have Supervisor privileges. Only authorized supervisors can verify inspection reports.'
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
        await loadMonitorData();
      }
    } catch (err) {
      Alert.alert('Review Failed', err.response?.data?.message || 'Unable to update report status.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleCreateTask = async () => {
    if (!newTaskTitle.trim()) {
      Alert.alert('Missing Title', 'Please provide a task title or problem description.');
      return;
    }

    // Determine assigned inspector
    let targetInspectorId = selectedInspectorId;
    if (!targetInspectorId && allInspectors.length > 0) {
      targetInspectorId = allInspectors[0]._id || allInspectors[0].id;
    }

    try {
      setSubmittingTask(true);
      const res = await supervisorApi.createTask({
        title: newTaskTitle.trim(),
        description: newTaskDescription.trim() || `Inspection and verification of ${newTaskTitle.trim()}`,
        category: newTaskCategory || 'general_maintenance',
        priority: newTaskPriority || 'high',
        assignedTo: targetInspectorId,
        deadline: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        location: {
          address: newTaskAddress.trim() || 'Designated Inspection Area',
          coordinates: [72.5714, 23.0225],
        },
      });

      if (res.data?.success) {
        Alert.alert('Task Dispatched', `Inspection task "${newTaskTitle.trim()}" dispatched successfully!`);
        setCreateModalVisible(false);
        setNewTaskTitle('');
        setNewTaskDescription('');
        setNewTaskAddress('');
        await loadMonitorData();
      }
    } catch (err) {
      const errorMsg =
        err.response?.data?.message ||
        err.response?.data?.errors?.map((e) => `${e.field}: ${e.message}`).join('\n') ||
        'Unable to create task.';
      Alert.alert('Task Creation Failed', errorMsg);
    } finally {
      setSubmittingTask(false);
    }
  };

  const handleOpenDispatchModal = () => {
    if (!isSupervisor) {
      Alert.alert(
        'Supervisor Privileges Required',
        'Your account is currently registered as a Field Inspector. Task dispatching is reserved for authorized Command Supervisors under enterprise RBAC policy.'
      );
      return;
    }
    setCreateModalVisible(true);
  };

  // Metrics & Filter Collections
  const totalInspectors = allInspectors.length || 3;
  const pendingReviewReports = allReports.filter((r) => r.reviewStatus === 'submitted');
  const completedReviewReports = allReports.filter((r) => r.reviewStatus === 'approved');
  const workingTasksList = allTasks.filter((t) =>
    ['assigned', 'accepted', 'in_progress'].includes(t.status)
  );
  const completedTasks = allTasks.filter((t) => t.status === 'completed').length;
  const activeTasks = workingTasksList.length;

  let displayedItems = [];
  if (reportFilterTab === 'pending') {
    displayedItems = pendingReviewReports.map((r) => ({ type: 'report', data: r }));
  } else if (reportFilterTab === 'working') {
    displayedItems = workingTasksList.map((t) => ({ type: 'task', data: t }));
  } else if (reportFilterTab === 'completed') {
    displayedItems = completedReviewReports.map((r) => ({ type: 'report', data: r }));
  } else {
    displayedItems = [
      ...allReports.map((r) => ({ type: 'report', data: r })),
      ...workingTasksList.map((t) => ({ type: 'task', data: t })),
    ];
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#14b8a6" />}
      showsVerticalScrollIndicator={false}
    >
      {/* Read-Only Notice if Inspector accesses Monitor Screen */}
      {!isSupervisor && (
        <View
          style={styles.rbacNoticeBanner}
          accessible={true}
          accessibilityRole="alert"
          accessibilityLabel="Read-only mode notice. Signed in as Field Inspector. Supervisory dispatch and approvals require Supervisor credentials."
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
            <ShieldAlert size={20} color="#f59e0b" />
            <View style={{ flex: 1 }}>
              <Text style={styles.rbacNoticeTitle}>View-Only Preview Mode</Text>
              <Text style={styles.rbacNoticeSub}>
                Signed in as Field Inspector ({user?.name}). Supervisory task dispatching and report certifications require an authorized Supervisor account.
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Screen Header */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <View style={styles.roleTag} accessible={true} accessibilityLabel="Operational Mode: Command Monitor">
            <Text style={styles.roleTagText}>COMMAND MONITOR</Text>
          </View>
          <View
            style={[styles.networkBadge, isOnline ? styles.onlineBadge : styles.offlineBadge]}
            accessible={true}
            accessibilityLabel={`Network status: ${isOnline ? 'Live Connected' : 'Offline'}`}
          >
            {isOnline ? <Wifi size={12} color="#10b981" /> : <WifiOff size={12} color="#f59e0b" />}
            <Text style={[styles.networkText, isOnline ? styles.onlineText : styles.offlineText]}>
              {isOnline ? 'Live Connected' : 'Offline'}
            </Text>
          </View>
        </View>

        <Text style={styles.screenTitle} accessibilityRole="header">
          Operations Command Center
        </Text>
        <Text style={styles.screenSubtitle}>
          Supervisor: {user?.name || 'Chief Supervisor'} • {user?.department || 'Operations Management'}
        </Text>

        <TouchableOpacity
          style={styles.dispatchButton}
          onPress={handleOpenDispatchModal}
          activeOpacity={0.85}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Dispatch new inspection task"
          accessibilityHint="Opens dialog to assign a new inspection to field personnel"
        >
          <PlusCircle size={17} color="#ffffff" />
          <Text style={styles.dispatchButtonText}>Dispatch New Inspection Task</Text>
        </TouchableOpacity>
      </View>

      {/* 4 Primary Operational KPI Cards */}
      <View style={styles.kpiGrid}>
        <View
          style={styles.kpiCard}
          accessible={true}
          accessibilityRole="summary"
          accessibilityLabel={`${totalInspectors} active field inspectors on roster`}
        >
          <View style={styles.kpiIconWrapper} accessible={false}>
            <Users size={18} color="#0284c7" />
          </View>
          <Text style={styles.kpiValue}>{totalInspectors}</Text>
          <Text style={styles.kpiLabel}>Field Inspectors</Text>
          <Text style={styles.kpiSub}>Active Personnel</Text>
        </View>

        <View
          style={styles.kpiCard}
          accessible={true}
          accessibilityRole="summary"
          accessibilityLabel={`${activeTasks} inspection tasks currently in progress`}
        >
          <View style={[styles.kpiIconWrapper, { backgroundColor: 'rgba(245, 158, 11, 0.15)' }]} accessible={false}>
            <Clock size={18} color="#f59e0b" />
          </View>
          <Text style={styles.kpiValue}>{activeTasks}</Text>
          <Text style={styles.kpiLabel}>Active Tasks</Text>
          <Text style={styles.kpiSub}>In Progress</Text>
        </View>

        <View
          style={[styles.kpiCard, pendingReviewReports.length > 0 && styles.kpiCardAlert]}
          accessible={true}
          accessibilityRole="summary"
          accessibilityLabel={`${pendingReviewReports.length} inspection reports awaiting supervisor review`}
        >
          <View style={[styles.kpiIconWrapper, { backgroundColor: 'rgba(239, 68, 68, 0.15)' }]} accessible={false}>
            <AlertTriangle size={18} color="#ef4444" />
          </View>
          <Text style={[styles.kpiValue, pendingReviewReports.length > 0 && { color: '#ef4444' }]}>
            {pendingReviewReports.length}
          </Text>
          <Text style={styles.kpiLabel}>Awaiting Review</Text>
          <Text style={styles.kpiSub}>Action Required</Text>
        </View>

        <View
          style={styles.kpiCard}
          accessible={true}
          accessibilityRole="summary"
          accessibilityLabel={`${completedTasks} inspections completed and verified safe`}
        >
          <View style={[styles.kpiIconWrapper, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]} accessible={false}>
            <CheckCircle2 size={18} color="#10b981" />
          </View>
          <Text style={styles.kpiValue}>{completedTasks}</Text>
          <Text style={styles.kpiLabel}>Completed</Text>
          <Text style={styles.kpiSub}>Verified Safe</Text>
        </View>
      </View>

      {/* ========================================================================= */}
      {/* SECTION: Reports Awaiting Supervisor Review & Inspection                  */}
      {/* ========================================================================= */}
      <View style={styles.sectionContainer}>
        <View style={styles.sectionHeaderStack}>
          <View style={styles.sectionTitleRow}>
            <FileCheck size={18} color="#14b8a6" />
            <Text style={styles.sectionTitle} accessibilityRole="header" numberOfLines={1} ellipsizeMode="tail">
              Inspection Reports & Evidence Verification
            </Text>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterPillScroll}
          >
            <TouchableOpacity
              style={[styles.filterPill, reportFilterTab === 'pending' && styles.filterPillActive]}
              onPress={() => setReportFilterTab('pending')}
              accessible={true}
              accessibilityRole="tab"
              accessibilityLabel={`Awaiting verification filter, ${pendingReviewReports.length} pending`}
              accessibilityState={{ selected: reportFilterTab === 'pending' }}
            >
              <Text style={[styles.filterPillText, reportFilterTab === 'pending' && styles.filterPillTextActive]} numberOfLines={1}>
                Pending ({pendingReviewReports.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.filterPill, reportFilterTab === 'working' && styles.filterPillActive]}
              onPress={() => setReportFilterTab('working')}
              accessible={true}
              accessibilityRole="tab"
              accessibilityLabel={`Working currently filter, ${workingTasksList.length} active`}
              accessibilityState={{ selected: reportFilterTab === 'working' }}
            >
              <Text style={[styles.filterPillText, reportFilterTab === 'working' && styles.filterPillTextActive]} numberOfLines={1}>
                Working ({workingTasksList.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.filterPill, reportFilterTab === 'completed' && styles.filterPillActive]}
              onPress={() => setReportFilterTab('completed')}
              accessible={true}
              accessibilityRole="tab"
              accessibilityLabel={`Completed reports filter, ${completedReviewReports.length} completed`}
              accessibilityState={{ selected: reportFilterTab === 'completed' }}
            >
              <Text style={[styles.filterPillText, reportFilterTab === 'completed' && styles.filterPillTextActive]} numberOfLines={1}>
                Completed ({completedReviewReports.length})
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.filterPill, reportFilterTab === 'all' && styles.filterPillActive]}
              onPress={() => setReportFilterTab('all')}
              accessible={true}
              accessibilityRole="tab"
              accessibilityLabel={`All reports filter, ${allReports.length + workingTasksList.length} total`}
              accessibilityState={{ selected: reportFilterTab === 'all' }}
            >
              <Text style={[styles.filterPillText, reportFilterTab === 'all' && styles.filterPillTextActive]} numberOfLines={1}>
                All ({allReports.length + workingTasksList.length})
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </View>

        {displayedItems.length === 0 ? (
          <View style={styles.emptyCard} accessible={true} accessibilityLabel="No inspection reports currently in this category">
            <CheckCircle2 size={36} color="#10b981" style={{ marginBottom: 8 }} />
            <Text style={styles.emptyTitle}>
              {reportFilterTab === 'pending'
                ? 'All Inspection Reports Verified'
                : reportFilterTab === 'working'
                ? 'No Inspections Working Currently'
                : reportFilterTab === 'completed'
                ? 'No Completed Reports Yet'
                : 'No Reports Found'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {reportFilterTab === 'pending'
                ? 'When field personnel submit completed inspection drafts, they appear here for verification and evidence inspection.'
                : reportFilterTab === 'working'
                ? 'Tasks currently being executed on-site by field inspectors will be listed here.'
                : reportFilterTab === 'completed'
                ? 'Verified and approved inspection reports are archived in Completed Reports History.'
                : 'All operational records will appear here.'}
            </Text>
          </View>
        ) : (
          displayedItems.map((item) => {
            if (item.type === 'task') {
              const task = item.data;
              return (
                <View
                  key={`task-${task._id || task.id}`}
                  style={[styles.reportReviewCard, { borderColor: 'rgba(56, 189, 248, 0.35)' }]}
                  accessible={true}
                  accessibilityRole="summary"
                  accessibilityLabel={`Working inspection: ${task.title}, assigned to ${task.assignedTo?.name || 'Inspector'}`}
                >
                  <View style={styles.reportReviewHeader}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={styles.reportTaskTitle} numberOfLines={2}>
                        {task.title}
                      </Text>
                      <Text style={styles.reportInspectorName}>
                        Inspector: {task.assignedTo?.name || 'Field Inspector'} •{' '}
                        {task.assignedTo?.department || 'Operations'}
                      </Text>
                    </View>
                    <StatusBadge status="high" label="WORKING CURRENTLY" />
                  </View>

                  <View style={styles.reportMetaRow}>
                    <MapPin size={13} color="#94a3b8" />
                    <Text style={styles.reportMetaText} numberOfLines={1}>
                      {task.location?.address || 'Site Inspection Coordinates'}
                    </Text>
                  </View>

                  <View style={styles.reportMetaRow}>
                    <Clock size={13} color="#94a3b8" />
                    <Text style={styles.reportMetaText}>
                      Deadline: {new Date(task.deadline).toLocaleDateString()} • Priority: {(task.priority || 'medium').toUpperCase()}
                    </Text>
                  </View>

                  <View style={styles.workingNoticeBox}>
                    <Activity size={14} color="#38bdf8" />
                    <Text style={styles.workingNoticeText}>
                      On-site inspection in progress by {task.assignedTo?.name || 'Inspector'}.
                    </Text>
                  </View>
                </View>
              );
            }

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
                key={report._id || report.id || report.clientReportId}
                style={[
                  styles.reportReviewCard,
                  isApproved && { borderColor: 'rgba(16, 185, 129, 0.35)' },
                ]}
                accessible={true}
                accessibilityRole="summary"
                accessibilityLabel={`Report for ${report.taskId?.title || 'Inspection'}, Inspector: ${
                  report.inspectorId?.name || 'Field Inspector'
                }, Status: ${report.reviewStatus}, ${uniquePhotos.length} photos attached`}
              >
                {/* Header */}
                <View style={styles.reportReviewHeader}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.reportTaskTitle} numberOfLines={2}>
                      {report.taskId?.title || 'Infrastructure Field Inspection'}
                    </Text>
                    <Text style={styles.reportInspectorName}>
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
                        : 'NEEDS VERIFICATION'
                    }
                  />
                </View>

                {/* Location row */}
                <View style={styles.reportMetaRow}>
                  <MapPin size={13} color="#94a3b8" />
                  <Text style={styles.reportMetaText} numberOfLines={1}>
                    {report.location?.address || 'Site Inspection Coordinates'}
                  </Text>
                </View>

                {/* Date row */}
                <View style={styles.reportMetaRow}>
                  <Calendar size={13} color="#94a3b8" />
                  <Text style={styles.reportMetaText}>
                    Date:{' '}
                    {report.inspectionDate
                      ? new Date(report.inspectionDate).toLocaleDateString()
                      : 'Recent Inspection'}{' '}
                    {isApproved && report.reviewedAt ? `• Approved: ${new Date(report.reviewedAt).toLocaleDateString()}` : ''}
                  </Text>
                </View>

                {/* Stats row with observation & photo count */}
                <View style={styles.reportStatsRow}>
                  <Text style={styles.reportStatChip}>
                    Observations: {report.observations?.length || 0}
                  </Text>
                  <Text style={styles.reportStatChip}>
                    Checklist: {report.checklist?.filter((c) => c.status === 'pass' || c.status === 'completed').length || 0} Passed
                  </Text>
                  <Text style={[styles.reportStatChip, uniquePhotos.length > 0 && styles.reportStatChipHighlight]}>
                    📷 Photos: {uniquePhotos.length} Attached
                  </Text>
                </View>

                {/* Photo Preview Strip if photos attached */}
                {uniquePhotos.length > 0 && (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={styles.photoThumbnailStrip}
                    accessible={true}
                    accessibilityLabel="Attached inspection photo previews"
                  >
                    {uniquePhotos.slice(0, 4).map((pUrl, pIdx) => {
                      const fullUri = resolvePhotoUri(pUrl);
                      return (
                        <TouchableOpacity
                          key={pIdx}
                          style={styles.photoThumbWrapper}
                          onPress={() => handleOpenFullscreenImage(fullUri)}
                          accessible={true}
                          accessibilityRole="image"
                          accessibilityLabel={`Inspection photo thumbnail ${pIdx + 1} of ${uniquePhotos.length}. Tap to view full size.`}
                          accessibilityHint="Opens high-resolution image viewer"
                        >
                          <Image
                            source={{ uri: fullUri }}
                            style={styles.photoThumb}
                            resizeMode="cover"
                          />
                          <View style={styles.thumbZoomOverlay}>
                            <ZoomIn size={12} color="#ffffff" />
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                    {uniquePhotos.length > 4 && (
                      <TouchableOpacity
                        style={styles.photoMorePill}
                        onPress={() => handleOpenReportDetails(report)}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel={`View ${uniquePhotos.length - 4} more photos`}
                      >
                        <Text style={styles.photoMoreText}>+{uniquePhotos.length - 4} More</Text>
                      </TouchableOpacity>
                    )}
                  </ScrollView>
                )}

                {/* Supervisor Feedback preview if present */}
                {report.supervisorFeedback ? (
                  <View style={[styles.reportFeedbackPreviewBox, isApproved && { borderColor: 'rgba(16, 185, 129, 0.35)' }]}>
                    <Text style={styles.reportFeedbackPreviewTitle}>
                      {isApproved ? 'Supervisor Certification Remarks:' : 'Supervisor Revision Directive:'}
                    </Text>
                    <Text style={styles.reportFeedbackPreviewBody}>{report.supervisorFeedback}</Text>
                  </View>
                ) : null}

                {/* Action Buttons */}
                <View style={styles.reportActionRow}>
                  {/* Primary View Details Button */}
                  <TouchableOpacity
                    style={[styles.inspectButton, isApproved && { backgroundColor: '#059669' }]}
                    onPress={() => handleOpenReportDetails(report)}
                    activeOpacity={0.85}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={
                      isApproved
                        ? `Inspect full completed details for ${report.taskId?.title || 'task'}`
                        : `Inspect full report details and attached photos for ${report.taskId?.title || 'task'}`
                    }
                  >
                    <Eye size={15} color="#ffffff" style={{ marginRight: 6 }} />
                    <Text style={styles.inspectButtonText} numberOfLines={1} ellipsizeMode="tail">
                      {isApproved ? 'Inspect Full Details' : isPending ? 'Inspect & Review' : 'Inspect Details'}
                    </Text>
                  </TouchableOpacity>

                  {/* Fast Action Buttons if Pending */}
                  {isPending && (
                    <View style={styles.quickActionButtons}>
                      <TouchableOpacity
                        style={styles.quickApproveButton}
                        onPress={() => handleReviewReport(report._id || report.id, 'approved')}
                        activeOpacity={0.85}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel="Quick Approve Report"
                        accessibilityHint="Approves this report and moves it to completed history"
                      >
                        <Check size={14} color="#ffffff" />
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.quickRejectButton}
                        onPress={() => handleOpenReportDetails(report)}
                        activeOpacity={0.85}
                        accessible={true}
                        accessibilityRole="button"
                        accessibilityLabel="Request Revision"
                      >
                        <X size={14} color="#f87171" />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </View>
            );
          })
        )}
      </View>

      {/* Field Inspectors Operations Roster */}
      <View style={styles.sectionContainer}>
        <View style={styles.sectionHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Users size={18} color="#0284c7" />
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Field Inspectors Operations Roster
            </Text>
          </View>
          <Text style={styles.sectionBadge}>{allInspectors.length || 3} Personnel</Text>
        </View>

        {(allInspectors.length > 0
          ? allInspectors
          : [
              { _id: '1', name: 'Jordan Rivera', department: 'Roads & Pavement', email: 'jordan.rivera@fieldlog.org', phone: '+1 (555) 019-2834' },
              { _id: '2', name: 'Samira Patel', department: 'Drainage & Culverts', email: 'samira.patel@fieldlog.org', phone: '+1 (555) 014-9921' },
              { _id: '3', name: 'Marcus Vance', department: 'Electrical & Lighting', email: 'marcus.vance@fieldlog.org', phone: '+1 (555) 012-7740' },
            ]
        ).map((inspector) => (
          <View
            key={inspector._id || inspector.id}
            style={styles.inspectorCard}
            accessible={true}
            accessibilityRole="summary"
            accessibilityLabel={`Inspector ${inspector.name}, Department: ${inspector.department || 'Operations'}, Status: On Shift`}
          >
            <View style={styles.inspectorAvatar} accessible={false}>
              <Text style={styles.inspectorAvatarText}>
                {inspector.name ? inspector.name.charAt(0) : 'I'}
              </Text>
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.inspectorName}>{inspector.name}</Text>
              <Text style={styles.inspectorDept}>{inspector.department || 'Field Inspector'}</Text>
              <Text style={styles.inspectorContact} numberOfLines={1}>{inspector.email}</Text>
            </View>
            <View style={styles.inspectorBadge}>
              <UserCheck size={14} color="#10b981" />
              <Text style={styles.inspectorBadgeText}>On Shift</Text>
            </View>
          </View>
        ))}
      </View>

      {/* ========================================================================= */}
      {/* SECTION: Reports Archive & History Option on Dashboard at Bottom          */}
      {/* ========================================================================= */}
      <View style={styles.sectionContainer}>
        <View style={styles.sectionHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <FileCheck size={18} color="#14b8a6" />
            <Text style={styles.sectionTitle} accessibilityRole="header">
              Reports History & Archive Center
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/reports')}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="View full reports center"
          >
            <Text style={styles.viewAllText}>View All History →</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.reportsBannerCard}>
          <Text style={styles.reportsBannerTitle}>
            Operational Reports & Verification Center
          </Text>
          <Text style={styles.reportsBannerSub}>
            Inspect all historical reports, track field teams working currently, and examine completed verification records.
          </Text>

          {/* Quick status selector chips */}
          <View style={styles.reportsStatusRow}>
            <TouchableOpacity
              style={styles.reportsStatusChip}
              onPress={() => {
                setReportFilterTab('pending');
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.reportsStatusCount}>{pendingReviewReports.length}</Text>
              <Text style={styles.reportsStatusLabel}>Pending Review</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.reportsStatusChip}
              onPress={() => {
                setReportFilterTab('working');
              }}
              activeOpacity={0.8}
            >
              <Text style={[styles.reportsStatusCount, { color: '#38bdf8' }]}>{workingTasksList.length}</Text>
              <Text style={styles.reportsStatusLabel}>Working Currently</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.reportsStatusChip}
              onPress={() => {
                setReportFilterTab('completed');
              }}
              activeOpacity={0.8}
            >
              <Text style={[styles.reportsStatusCount, { color: '#10b981' }]}>{completedReviewReports.length}</Text>
              <Text style={styles.reportsStatusLabel}>Completed History</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.openReportsScreenButton}
            onPress={() => router.push('/(tabs)/reports')}
            activeOpacity={0.85}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Open dedicated Reports Center screen"
          >
            <FileCheck size={16} color="#ffffff" />
            <Text style={styles.openReportsScreenButtonText} numberOfLines={1} ellipsizeMode="tail">
              Open Full Reports Screen ({allReports.length + workingTasksList.length} Total Records)
            </Text>
            <ArrowRight size={16} color="#ffffff" />
          </TouchableOpacity>
        </View>
      </View>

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
          <View style={[styles.modalContent, styles.reportDetailModalContent]}>
            {/* Modal Header */}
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
                accessibilityLabel="Close report details modal"
                style={styles.modalCloseBtn}
              >
                <X size={22} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 520 }} contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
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

                  {/* ============================================================= */}
                  {/* ATTACHED PHOTOGRAPHIC EVIDENCE GALLERY                       */}
                  {/* ============================================================= */}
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
                                  accessibilityLabel={`Inspection Evidence Photo ${index + 1} of ${uniquePhotos.length}. Tap to zoom.`}
                                  accessibilityHint="Opens full-screen high-resolution photo viewer"
                                >
                                  <Image
                                    source={{ uri: resolved }}
                                    style={styles.photoGridImage}
                                    resizeMode="cover"
                                  />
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

                  {/* ============================================================= */}
                  {/* FIELD OBSERVATIONS & DEFECTS                                  */}
                  {/* ============================================================= */}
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
                              <Text style={styles.obsItemTitle}>{obs.title || `Observation #${obsIdx + 1}`}</Text>
                              <Text style={styles.obsItemCategory}>Category: {obs.category || 'General Defect'}</Text>
                            </View>
                            <StatusBadge status={obs.severity || 'medium'} label={(obs.severity || 'MEDIUM').toUpperCase()} />
                          </View>

                          {obs.condition && (
                            <Text style={styles.obsConditionTag}>Observed Condition: {obs.condition}</Text>
                          )}

                          {obs.description ? (
                            <Text style={styles.obsDescriptionText}>{obs.description}</Text>
                          ) : null}

                          {/* Photos specifically attached to this observation */}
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

                  {/* ============================================================= */}
                  {/* FIELD CHECKLIST VERIFICATION                                  */}
                  {/* ============================================================= */}
                  <View style={styles.detailSectionCard}>
                    <View style={styles.detailSectionTitleRow}>
                      <ClipboardList size={16} color="#10b981" />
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
                                {chk.title}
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

                  {/* ============================================================= */}
                  {/* SUPERVISOR VERIFICATION & DECISION SECTION                    */}
                  {/* ============================================================= */}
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
                            : 'Verified & Archived'}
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
                          accessibilityHint="Type instructions or revision requests for the field inspector"
                        />

                        {/* Vertical Stack Action Buttons (Full Width - Prevents button text truncation/overflow) */}
                        <View style={styles.modalActionButtonsCol}>
                          <TouchableOpacity
                            style={[styles.modalApproveButtonFull, submittingReview && { opacity: 0.6 }]}
                            onPress={() => handleReviewReport(selectedReport._id || selectedReport.id, 'approved')}
                            disabled={submittingReview}
                            activeOpacity={0.85}
                            accessible={true}
                            accessibilityRole="button"
                            accessibilityLabel="Approve and certify this inspection report"
                            accessibilityHint="Certifies the report and moves it to completed history"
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
                            onPress={() => handleReviewReport(selectedReport._id || selectedReport.id, 'rejected')}
                            disabled={submittingReview}
                            activeOpacity={0.85}
                            accessible={true}
                            accessibilityRole="button"
                            accessibilityLabel="Request inspector revision"
                            accessibilityHint="Sends the report back to the field inspector with your feedback"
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

      {/* ========================================================================= */}
      {/* MODAL 2: FULL-SCREEN HIGH-RESOLUTION PHOTO VIEWER                         */}
      {/* ========================================================================= */}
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

      {/* ========================================================================= */}
      {/* MODAL 3: TASK DISPATCH MODAL                                              */}
      {/* ========================================================================= */}
      <Modal
        visible={createModalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setCreateModalVisible(false)}
        accessibilityViewIsModal={true}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle} accessibilityRole="header">Dispatch Inspection Task</Text>
                <Text style={styles.modalSubtitle}>Assign a structured field checklist to an inspector</Text>
              </View>
              <TouchableOpacity
                onPress={() => setCreateModalVisible(false)}
                activeOpacity={0.8}
                accessible={true}
                accessibilityRole="button"
                accessibilityLabel="Close task dispatch dialog"
              >
                <X size={22} color="#94a3b8" />
              </TouchableOpacity>
            </View>

            <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
              <Text style={styles.modalLabel}>TASK / PROBLEM TITLE</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. Any problem (Pothole, Broken Cable, Water Leakage, Structural Defect...)"
                placeholderTextColor="#64748b"
                value={newTaskTitle}
                onChangeText={setNewTaskTitle}
                accessible={true}
                accessibilityLabel="Task Title Input"
              />

              <Text style={styles.modalLabel}>PROBLEM CATEGORY / TYPE</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                {[
                  { key: 'general_maintenance', label: 'General Problem' },
                  { key: 'road_potholes', label: 'Roads & Pavement' },
                  { key: 'drainage_systems', label: 'Drainage & Water' },
                  { key: 'streetlights', label: 'Electrical & Lighting' },
                  { key: 'public_facilities', label: 'Public Facilities' },
                  { key: 'construction', label: 'Construction Site' },
                ].map((cat) => {
                  const isSelected = newTaskCategory === cat.key;
                  return (
                    <TouchableOpacity
                      key={cat.key}
                      style={[styles.modalCategoryChip, isSelected && styles.modalCategoryChipActive]}
                      onPress={() => setNewTaskCategory(cat.key)}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel={`Category ${cat.label}`}
                      accessibilityState={{ selected: isSelected }}
                    >
                      <Text style={[styles.modalCategoryText, isSelected && styles.modalCategoryTextActive]}>
                        {cat.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={styles.modalLabel}>SITE LOCATION / AREA NAME (ANYWHERE)</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. Any area name, street, colony, landmark or city anywhere"
                placeholderTextColor="#64748b"
                value={newTaskAddress}
                onChangeText={setNewTaskAddress}
                accessible={true}
                accessibilityLabel="Site Address Input"
              />

              <Text style={styles.modalLabel}>INSPECTION DETAILS / INSTRUCTIONS (OPTIONAL)</Text>
              <TextInput
                style={[styles.modalInput, { height: 70, textAlignVertical: 'top' }]}
                placeholder="Specific instructions or defect observations to examine (optional)..."
                placeholderTextColor="#64748b"
                value={newTaskDescription}
                onChangeText={setNewTaskDescription}
                multiline
                accessible={true}
                accessibilityLabel="Inspection Details Input"
              />

              <Text style={styles.modalLabel}>ASSIGN TO FIELD PERSONNEL</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                {(allInspectors.length > 0 ? allInspectors : [
                  { _id: '1', name: 'Jordan Rivera' },
                  { _id: '2', name: 'Samira Patel' },
                  { _id: '3', name: 'Marcus Vance' },
                ]).map((ins) => {
                  const id = ins._id || ins.id;
                  const isSelected = selectedInspectorId === id;
                  return (
                    <TouchableOpacity
                      key={id}
                      style={[styles.modalInspectorChip, isSelected && styles.modalInspectorChipActive]}
                      onPress={() => setSelectedInspectorId(id)}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel={`Assign to ${ins.name}`}
                      accessibilityState={{ selected: isSelected }}
                    >
                      <Text style={[styles.modalInspectorText, isSelected && styles.modalInspectorTextActive]}>
                        {ins.name}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <Text style={styles.modalLabel}>PRIORITY LEVEL</Text>
              <View style={styles.priorityRow}>
                {['low', 'medium', 'high', 'critical'].map((p) => {
                  const isSelected = newTaskPriority === p;
                  return (
                    <TouchableOpacity
                      key={p}
                      style={[styles.priorityChip, isSelected && styles.priorityChipActive]}
                      onPress={() => setNewTaskPriority(p)}
                      accessible={true}
                      accessibilityRole="button"
                      accessibilityLabel={`Priority ${p}`}
                      accessibilityState={{ selected: isSelected }}
                    >
                      <Text style={[styles.priorityChipText, isSelected && styles.priorityChipTextActive]} numberOfLines={1}>
                        {p.toUpperCase()}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            <TouchableOpacity
              style={styles.modalSubmitButton}
              onPress={handleCreateTask}
              disabled={submittingTask}
              activeOpacity={0.85}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Dispatch task to field inspector"
            >
              {submittingTask ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Send size={16} color="#ffffff" />
                  <Text style={styles.modalSubmitButtonText}>Dispatch to Field Inspector</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b1329',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 95,
  },
  header: {
    marginBottom: 18,
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  roleTag: {
    backgroundColor: 'rgba(20, 184, 166, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(20, 184, 166, 0.3)',
  },
  roleTagText: {
    color: '#2dd4bf',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  networkBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 4,
  },
  onlineBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  offlineBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  networkText: {
    fontSize: 10,
    fontWeight: '700',
  },
  onlineText: {
    color: '#10b981',
  },
  offlineText: {
    color: '#f59e0b',
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.3,
    lineHeight: 28,
  },
  screenSubtitle: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 3,
    marginBottom: 12,
  },
  dispatchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0d9488',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    minHeight: 48,
    gap: 8,
    shadowColor: '#14b8a6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  dispatchButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  rbacNoticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.4)',
    padding: 12,
    marginBottom: 16,
  },
  rbacNoticeTitle: {
    color: '#f59e0b',
    fontSize: 13,
    fontWeight: '700',
  },
  rbacNoticeSub: {
    color: '#e2e8f0',
    fontSize: 11,
    marginTop: 2,
    lineHeight: 15,
  },
  terminalSwitchLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#111d3d',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(2, 132, 199, 0.3)',
    minHeight: 46,
  },
  terminalSwitchLinkText: {
    color: '#38bdf8',
    fontSize: 12,
    fontWeight: '700',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 20,
  },
  kpiCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#111d3d',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  kpiCardAlert: {
    borderColor: '#ef4444',
  },
  kpiIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: 'rgba(2, 132, 199, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#e2e8f0',
    marginTop: 2,
  },
  kpiSub: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 1,
  },
  sectionContainer: {
    marginBottom: 22,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  sectionHeaderStack: {
    marginBottom: 12,
    gap: 10,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  filterPillScroll: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
    paddingRight: 8,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#ffffff',
    flexShrink: 1,
  },
  sectionBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#14b8a6',
    backgroundColor: 'rgba(20, 184, 166, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  filterPillRow: {
    flexDirection: 'row',
    gap: 6,
  },
  filterPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#111d3d',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  filterPillActive: {
    backgroundColor: '#0d9488',
    borderColor: '#14b8a6',
  },
  filterPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94a3b8',
  },
  filterPillTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  viewAllText: {
    color: '#14b8a6',
    fontSize: 12,
    fontWeight: '700',
  },
  reportReviewCard: {
    backgroundColor: '#111d3d',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  reportReviewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  reportTaskTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    lineHeight: 20,
  },
  reportInspectorName: {
    color: '#2dd4bf',
    fontSize: 12,
    marginTop: 2,
    fontWeight: '600',
  },
  reportMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  reportMetaText: {
    color: '#94a3b8',
    fontSize: 12,
  },
  reportStatsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  reportStatChip: {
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
  reportStatChipHighlight: {
    borderColor: '#0284c7',
    color: '#38bdf8',
  },
  photoThumbnailStrip: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  photoThumbWrapper: {
    width: 64,
    height: 64,
    borderRadius: 8,
    overflow: 'hidden',
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#334155',
    position: 'relative',
  },
  photoThumb: {
    width: '100%',
    height: '100%',
  },
  thumbZoomOverlay: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderRadius: 4,
    padding: 2,
  },
  photoMorePill: {
    width: 64,
    height: 64,
    borderRadius: 8,
    backgroundColor: '#0b1329',
    borderWidth: 1,
    borderColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoMoreText: {
    color: '#38bdf8',
    fontSize: 11,
    fontWeight: '700',
  },
  reportActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  inspectButton: {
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
  inspectButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  quickActionButtons: {
    flexDirection: 'row',
    gap: 6,
  },
  quickApproveButton: {
    backgroundColor: '#059669',
    width: 46,
    height: 46,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickRejectButton: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    width: 46,
    height: 46,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inspectorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111d3d',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  inspectorAvatar: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#0d9488',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inspectorAvatarText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  inspectorName: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  inspectorDept: {
    color: '#94a3b8',
    fontSize: 12,
  },
  inspectorContact: {
    color: '#64748b',
    fontSize: 11,
    marginTop: 1,
  },
  inspectorBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  inspectorBadgeText: {
    color: '#10b981',
    fontSize: 10,
    fontWeight: '700',
  },
  taskCard: {
    backgroundColor: '#111d3d',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  taskHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  taskTitle: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  taskDesc: {
    color: '#94a3b8',
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 10,
  },
  taskFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  taskMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    maxWidth: '55%',
  },
  taskMetaText: {
    color: '#64748b',
    fontSize: 11,
  },
  taskAssignee: {
    color: '#14b8a6',
    fontSize: 11,
    fontWeight: '600',
  },
  emptyCard: {
    backgroundColor: '#111d3d',
    borderRadius: 12,
    padding: 26,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  emptyTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  emptySubtitle: {
    color: '#94a3b8',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 16,
  },
  // Modal Common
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
  },
  reportDetailModalContent: {
    maxHeight: '88%',
    paddingBottom: 16,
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
  modalLabel: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginBottom: 6,
    marginTop: 8,
  },
  modalInput: {
    backgroundColor: '#0b1329',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
    color: '#ffffff',
    fontSize: 13,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 46,
  },
  modalInspectorChip: {
    backgroundColor: '#0b1329',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#1e293b',
    minHeight: 44,
    justifyContent: 'center',
  },
  modalInspectorChipActive: {
    backgroundColor: '#0d9488',
    borderColor: '#14b8a6',
  },
  modalInspectorText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },
  modalInspectorTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  modalCategoryChip: {
    backgroundColor: '#0b1329',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#1e293b',
    minHeight: 40,
    justifyContent: 'center',
  },
  modalCategoryChipActive: {
    backgroundColor: '#0284c7',
    borderColor: '#38bdf8',
  },
  modalCategoryText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },
  modalCategoryTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  priorityChip: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#0b1329',
    borderWidth: 1,
    borderColor: '#1e293b',
    minHeight: 44,
  },
  priorityChipActive: {
    backgroundColor: '#f59e0b',
    borderColor: '#fbbf24',
  },
  priorityChipText: {
    color: '#64748b',
    fontSize: 11,
    fontWeight: '700',
  },
  priorityChipTextActive: {
    color: '#ffffff',
  },
  modalSubmitButton: {
    backgroundColor: '#0d9488',
    borderRadius: 12,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  modalSubmitButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },

  // Detail Modal specific styles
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

  // Operational History & Archive Banner Styles
  workingNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(56, 189, 248, 0.1)',
    borderRadius: 8,
    padding: 10,
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
  },
  workingNoticeText: {
    color: '#38bdf8',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  reportFeedbackPreviewBox: {
    backgroundColor: '#0b1329',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
    marginBottom: 10,
  },
  reportFeedbackPreviewTitle: {
    color: '#f59e0b',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 2,
  },
  reportFeedbackPreviewBody: {
    color: '#e2e8f0',
    fontSize: 12,
    lineHeight: 16,
  },
  reportsBannerCard: {
    backgroundColor: '#111d3d',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  reportsBannerTitle: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
  },
  reportsBannerSub: {
    color: '#94a3b8',
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 12,
  },
  reportsStatusRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  reportsStatusChip: {
    flex: 1,
    backgroundColor: '#0b1329',
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: '#1e293b',
    alignItems: 'center',
  },
  reportsStatusCount: {
    color: '#f59e0b',
    fontSize: 16,
    fontWeight: '800',
  },
  reportsStatusLabel: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  openReportsScreenButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0d9488',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    gap: 8,
    minHeight: 48,
  },
  openReportsScreenButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
    flex: 1,
    textAlign: 'center',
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
});
