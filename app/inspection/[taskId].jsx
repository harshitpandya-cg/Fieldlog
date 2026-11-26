import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { uuidv4 } from '../../constants/uuid';
import {
  Camera,
  MapPin,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Plus,
  Trash2,
  Save,
  Send,
  RotateCcw,
  Check,
  ChevronDown,
  Info,
} from 'lucide-react-native';
import { getOfflineTasks, saveOfflineReport } from '../../constants/sqlite';
import { savePersistentPhoto } from '../../constants/fileStore';
import { useNativeFeatures } from '../../hooks/useNativeFeatures';
import { useSyncStore } from '../../hooks/useSync';
import { useAuthStore } from '../../hooks/useAuth';

export default function InspectionScreen() {
  const { taskId } = useLocalSearchParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const { isOnline, syncPendingReports, refreshPendingCount } = useSyncStore();
  const { getCurrentLocation, locationLoading } = useNativeFeatures();

  // Task & Checklist State
  const [task, setTask] = useState(null);
  const [checklistResponses, setChecklistResponses] = useState([]);
  const [observations, setObservations] = useState([]);

  // Location State
  const [currentLocation, setCurrentLocation] = useState(null);

  // Camera State
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [facing, setFacing] = useState('back');
  const cameraRef = useRef(null);

  // Add Observation Form Modal State
  const [isObservationModalOpen, setIsObservationModalOpen] = useState(false);
  const [obsTitle, setObsTitle] = useState('');
  const [obsCategory, setObsCategory] = useState('Pavement');
  const [obsDescription, setObsDescription] = useState('');
  const [obsSeverity, setObsSeverity] = useState('medium');
  const [obsCondition, setObsCondition] = useState('Fair');
  const [obsPhotos, setObsPhotos] = useState([]);

  const [saving, setSaving] = useState(false);

  // Strict Enterprise RBAC: Block supervisors from executing field inspections
  useEffect(() => {
    if (user?.role === 'supervisor') {
      Alert.alert(
        'Field Execution Restricted',
        'Command Supervisors review, verify, and certify submitted inspections. On-site inspection execution is restricted to Field Inspectors.',
        [{ text: 'Return to Command Monitor', onPress: () => router.replace('/(tabs)/monitor') }]
      );
    }
  }, [user]);

  useEffect(() => {
    async function init() {
      const cached = await getOfflineTasks();
      const found = cached.find((t) => t.id === taskId || t._id === taskId);
      if (found) {
        setTask(found);
        // Initialize checklist responses from template
        const initialChecklist = (found.checklistTemplate || []).map((item) => ({
          itemId: item.id,
          text: item.text,
          status: 'not_completed',
        }));
        setChecklistResponses(initialChecklist);
      }

      // Automatically capture GPS location upon entering inspection site
      const loc = await getCurrentLocation();
      if (loc) setCurrentLocation(loc);
    }
    init();
  }, [taskId]);

  // Handle Checklist Status Toggle
  const toggleChecklistStatus = (itemId, status) => {
    setChecklistResponses((prev) =>
      prev.map((item) => (item.itemId === itemId ? { ...item, status } : item))
    );
  };

  // Capture Photo with Camera
  const handleTakePhoto = async () => {
    if (!cameraRef.current) return;
    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        skipProcessing: false,
      });

      if (photo?.uri) {
        // Save photo persistently to FileSystem sandbox
        const persistentUri = await savePersistentPhoto(photo.uri);
        setObsPhotos((prev) => [...prev, persistentUri]);
        setIsCameraActive(false);
      }
    } catch (err) {
      console.warn('[Camera] Failed to capture photo:', err);
      Alert.alert('Camera Error', 'Could not capture photo. Please try again.');
    }
  };

  // Add New Observation
  const handleSaveObservation = () => {
    if (!obsTitle.trim() || !obsDescription.trim()) {
      Alert.alert('Observation Incomplete', 'Please provide an observation title and description.');
      return;
    }

    const newObs = {
      id: uuidv4(),
      title: obsTitle.trim(),
      category: obsCategory,
      description: obsDescription.trim(),
      severity: obsSeverity,
      condition: obsCondition,
      photos: obsPhotos,
      location: currentLocation
        ? {
            latitude: currentLocation.latitude,
            longitude: currentLocation.longitude,
            accuracy: currentLocation.accuracy,
          }
        : undefined,
      capturedAt: new Date().toISOString(),
    };

    setObservations((prev) => [...prev, newObs]);
    // Reset modal state
    setObsTitle('');
    setObsDescription('');
    setObsPhotos([]);
    setIsObservationModalOpen(false);
  };

  // Delete observation
  const handleDeleteObservation = (id) => {
    setObservations((prev) => prev.filter((o) => o.id !== id));
  };

  // Save / Submit Report
  const handleSubmitReport = async (isDraft = false) => {
    if (!task) return;

    // Validate mandatory checklist items if submitting for review
    if (!isDraft) {
      const incompleteMandatory = task.checklistTemplate?.filter((templateItem) => {
        if (!templateItem.isMandatory) return false;
        const response = checklistResponses.find((r) => r.itemId === templateItem.id);
        return !response || response.status === 'not_completed';
      });

      if (incompleteMandatory && incompleteMandatory.length > 0) {
        Alert.alert(
          'Mandatory Checklist Incomplete',
          `Please verify all mandatory checklist items before submitting for supervisor review. ${incompleteMandatory.length} items remain unchecked.`
        );
        return;
      }
    }

    setSaving(true);
    try {
      const clientReportId = uuidv4();
      const allPhotos = observations.flatMap((o) => o.photos);

      const localReport = {
        clientReportId,
        taskId: task.id || task._id,
        taskTitle: task.title,
        inspectorId: user?.id || user?._id || 'unknown',
        observations,
        checklist: checklistResponses,
        location: {
          latitude: currentLocation?.latitude || task.location?.coordinates?.[1] || 0,
          longitude: currentLocation?.longitude || task.location?.coordinates?.[0] || 0,
          accuracy: currentLocation?.accuracy || 0,
          address: currentLocation?.address || task.location?.address || '',
        },
        photoUrls: allPhotos,
        inspectionDate: new Date().toISOString(),
        synchronizationVersion: 1,
        syncStatus: 'pending_sync',
        reviewStatus: isDraft ? 'draft' : 'submitted',
        updatedAt: new Date().toISOString(),
      };

      // 1. Save directly into local SQLite database (100% offline safe)
      await saveOfflineReport(localReport);
      await refreshPendingCount();

      // 2. If online and not a draft, trigger immediate background sync
      if (isOnline && !isDraft) {
        syncPendingReports().catch(() => {});
      }

      setSaving(false);
      Alert.alert(
        isDraft ? 'Inspection Draft Saved' : 'Inspection Report Submitted',
        isDraft
          ? 'Your inspection draft is saved locally on this device. You can resume at any time.'
          : isOnline
          ? 'Report submitted and synchronized to supervisor operations.'
          : "You're offline. Your complete report and photos are safely stored on this device and will sync automatically when connectivity returns.",
        [
          {
            text: 'OK',
            onPress: () => router.replace('/(tabs)/reports'),
          },
        ]
      );
    } catch (err) {
      setSaving(false);
      console.error('[InspectionScreen] Error saving report:', err);
      Alert.alert('Save Error', 'Could not save report to local database. Please try again.');
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Site Header */}
        <View style={styles.headerCard}>
          <Text style={styles.taskTitle}>{task?.title || 'Inspection Form'}</Text>
          <Text style={styles.categoryBadge}>{task?.category?.replace('_', ' ').toUpperCase()}</Text>

          {/* GPS Coordinates Bar */}
          <View style={styles.gpsBar}>
            <MapPin size={16} color="#0d9488" />
            <View style={{ flex: 1 }}>
              <Text style={styles.gpsAddress}>
                {currentLocation?.address || task?.location?.address || 'Site inspection'}
              </Text>
              <Text style={styles.gpsCoords}>
                {currentLocation
                  ? `Lat: ${currentLocation.latitude.toFixed(5)}, Lng: ${currentLocation.longitude.toFixed(5)} (±${currentLocation.accuracy.toFixed(1)}m)`
                  : 'Coordinates pending verification'}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.refreshLocBtn}
              onPress={async () => {
                const loc = await getCurrentLocation();
                if (loc) setCurrentLocation(loc);
              }}
              disabled={locationLoading}
            >
              {locationLoading ? (
                <ActivityIndicator size="small" color="#0d9488" />
              ) : (
                <Text style={styles.refreshLocText}>Refresh GPS</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Section 1: Observations Manager */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>DEFECT OBSERVATIONS & FINDINGS</Text>
              <Text style={styles.sectionSubtitle}>
                Attach specific photos and severity ratings to issues
              </Text>
            </View>
            <TouchableOpacity
              style={styles.addObsBtn}
              onPress={() => setIsObservationModalOpen(true)}
              activeOpacity={0.8}
            >
              <Plus size={14} color="#ffffff" />
              <Text style={styles.addObsBtnText}>Add Observation</Text>
            </TouchableOpacity>
          </View>

          {/* Observations List */}
          {observations.map((obs, idx) => (
            <View key={obs.id || idx} style={styles.obsCard}>
              <View style={styles.obsHeader}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.obsTitle}>{obs.title}</Text>
                  <Text style={styles.obsCategory}>
                    Category: {obs.category} • Condition: {obs.condition}
                  </Text>
                </View>
                <View style={styles.obsBadge}>
                  <Text style={styles.obsBadgeText}>{obs.severity?.toUpperCase()}</Text>
                </View>
                <TouchableOpacity
                  onPress={() => handleDeleteObservation(obs.id)}
                  style={{ marginLeft: 8 }}
                >
                  <Trash2 size={16} color="#ef4444" />
                </TouchableOpacity>
              </View>

              <Text style={styles.obsDesc}>{obs.description}</Text>

              {obs.photos.length > 0 && (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.photoList}>
                  {obs.photos.map((uri, pIdx) => (
                    <Image key={pIdx} source={{ uri }} style={styles.obsThumbnail} />
                  ))}
                </ScrollView>
              )}
            </View>
          ))}

          {observations.length === 0 && (
            <View style={styles.emptyObsBox}>
              <Text style={styles.emptyObsText}>
                No observations recorded yet. Tap "+ Add Observation" to document issues with camera photos.
              </Text>
            </View>
          )}
        </View>

        {/* Section 2: Configurable Inspection Checklist */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.sectionTitle}>FIELD INSPECTION CHECKLIST</Text>
              <Text style={styles.sectionSubtitle}>
                Complete all mandatory verification criteria before submission
              </Text>
            </View>
          </View>

          <View style={styles.checklistCard}>
            {checklistResponses.map((item) => {
              const template = task?.checklistTemplate?.find((t) => t.id === item.itemId);
              const isMandatory = template?.isMandatory ?? true;

              return (
                <View key={item.itemId} style={styles.checklistItemRow}>
                  <View style={{ flex: 1, marginRight: 10 }}>
                    <Text style={styles.checklistText}>{item.text}</Text>
                    {isMandatory && <Text style={styles.mandatoryText}>* Required</Text>}
                  </View>

                  {/* 3-State Buttons: Completed / Not Completed / N/A */}
                  <View style={styles.toggleRow}>
                    <TouchableOpacity
                      style={[
                        styles.toggleBtn,
                        item.status === 'completed' && styles.toggleBtnCompleted,
                      ]}
                      onPress={() => toggleChecklistStatus(item.itemId, 'completed')}
                    >
                      <Check
                        size={12}
                        color={item.status === 'completed' ? '#ffffff' : '#64748b'}
                      />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.toggleBtn,
                        item.status === 'not_completed' && styles.toggleBtnIncomplete,
                      ]}
                      onPress={() => toggleChecklistStatus(item.itemId, 'not_completed')}
                    >
                      <XCircle
                        size={12}
                        color={item.status === 'not_completed' ? '#ffffff' : '#64748b'}
                      />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.toggleBtn, item.status === 'na' && styles.toggleBtnNA]}
                      onPress={() => toggleChecklistStatus(item.itemId, 'na')}
                    >
                      <Text
                        style={[
                          styles.toggleText,
                          item.status === 'na' && styles.toggleTextActive,
                        ]}
                      >
                        N/A
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Action Footer: Save Draft or Submit */}
      <View style={styles.footerBar}>
        <TouchableOpacity
          style={styles.draftBtn}
          onPress={() => handleSubmitReport(true)}
          disabled={saving}
        >
          <Save size={16} color="#0d9488" />
          <Text style={styles.draftBtnText} numberOfLines={1}>Save Draft</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.submitBtn}
          onPress={() => handleSubmitReport(false)}
          disabled={saving}
        >
          {saving ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <>
              <Send size={16} color="#ffffff" />
              <Text style={styles.submitBtnText} numberOfLines={1}>Submit Report</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Modal: Add Observation with Native Camera */}
      <Modal visible={isObservationModalOpen} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Document Defect Finding</Text>

            <TextInput
              style={styles.modalInput}
              placeholder="Finding Title (e.g. Deep asphalt crater at curb)"
              placeholderTextColor="#94a3b8"
              value={obsTitle}
              onChangeText={setObsTitle}
            />

            <TextInput
              style={[styles.modalInput, { height: 80 }]}
              placeholder="Detailed description of defect condition and severity..."
              placeholderTextColor="#94a3b8"
              value={obsDescription}
              onChangeText={setObsDescription}
              multiline
            />

            {/* Severity Selector */}
            <Text style={styles.modalLabel}>SEVERITY LEVEL</Text>
            <View style={styles.severityRow}>
              {['low', 'medium', 'high', 'critical'].map((sev) => {
                const active = obsSeverity === sev;
                return (
                  <TouchableOpacity
                    key={sev}
                    onPress={() => setObsSeverity(sev)}
                    style={[
                      styles.sevButton,
                      active &&
                        (sev === 'critical'
                          ? styles.sevCriticalActive
                          : sev === 'high'
                          ? styles.sevHighActive
                          : styles.sevActive),
                    ]}
                  >
                    <Text style={[styles.sevButtonText, active && styles.sevButtonTextActive]}>
                      {sev.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Photos Strip with Camera Button */}
            <Text style={styles.modalLabel}>PHOTOGRAPHIC EVIDENCE ({obsPhotos.length})</Text>
            <ScrollView horizontal style={styles.photoStrip}>
              {obsPhotos.map((uri, idx) => (
                <View key={idx} style={styles.photoContainer}>
                  <Image source={{ uri }} style={styles.photoPreview} />
                  <TouchableOpacity
                    style={styles.deletePhotoBtn}
                    onPress={() => setObsPhotos((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 size={12} color="#ffffff" />
                  </TouchableOpacity>
                </View>
              ))}

              <TouchableOpacity
                style={styles.cameraTriggerBtn}
                onPress={async () => {
                  if (!cameraPermission?.granted) {
                    const res = await requestCameraPermission();
                    if (!res.granted) {
                      Alert.alert(
                        'Camera Permission',
                        'Camera access is required to capture inspection photos.'
                      );
                      return;
                    }
                  }
                  setIsCameraActive(true);
                }}
              >
                <Camera size={24} color="#0d9488" />
                <Text style={styles.cameraTriggerText}>Capture Photo</Text>
              </TouchableOpacity>
            </ScrollView>

            {/* Modal Actions */}
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setIsObservationModalOpen(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleSaveObservation}>
                <Text style={styles.modalSaveText}>Save Observation</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Full-screen Native Camera View Modal */}
      <Modal visible={isCameraActive} animationType="fade">
        <View style={styles.cameraScreen}>
          <CameraView ref={cameraRef} style={styles.cameraView} facing={facing}>
            {/* Header Controls */}
            <View style={styles.cameraHeader}>
              <TouchableOpacity
                style={styles.cameraCloseBtn}
                onPress={() => setIsCameraActive(false)}
              >
                <XCircle size={28} color="#ffffff" />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.cameraFlipBtn}
                onPress={() => setFacing((prev) => (prev === 'back' ? 'front' : 'back'))}
              >
                <RotateCcw size={24} color="#ffffff" />
              </TouchableOpacity>
            </View>

            {/* Shutter Button Bar */}
            <View style={styles.shutterBar}>
              <TouchableOpacity
                style={styles.shutterButton}
                onPress={handleTakePhoto}
                activeOpacity={0.7}
              >
                <View style={styles.shutterInner} />
              </TouchableOpacity>
            </View>
          </CameraView>
        </View>
      </Modal>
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
  headerCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 16,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
  },
  categoryBadge: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0d9488',
    marginTop: 2,
    letterSpacing: 0.5,
  },
  gpsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#f8fafc',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginTop: 12,
  },
  gpsAddress: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1e293b',
  },
  gpsCoords: {
    fontSize: 10,
    color: '#64748b',
    fontFamily: 'monospace',
    marginTop: 1,
  },
  refreshLocBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#f0fdfa',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#ccfbf1',
  },
  refreshLocText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0d9488',
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
    letterSpacing: 0.5,
  },
  sectionSubtitle: {
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 1,
  },
  addObsBtn: {
    backgroundColor: '#0d9488',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    minHeight: 40,
  },
  addObsBtnText: {
    color: '#ffffff',
    fontSize: 11,
    fontWeight: '700',
  },
  obsCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 10,
  },
  obsHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  obsTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  obsCategory: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 1,
  },
  obsBadge: {
    backgroundColor: '#fee2e2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  obsBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#b91c1c',
  },
  obsDesc: {
    fontSize: 12,
    color: '#334155',
    marginTop: 6,
    lineHeight: 16,
  },
  photoList: {
    marginTop: 10,
  },
  obsThumbnail: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 8,
  },
  emptyObsBox: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  emptyObsText: {
    fontSize: 11,
    color: '#94a3b8',
    textAlign: 'center',
    lineHeight: 16,
  },
  checklistCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  checklistItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  checklistText: {
    fontSize: 12,
    color: '#1e293b',
    fontWeight: '500',
    lineHeight: 17,
  },
  mandatoryText: {
    fontSize: 10,
    color: '#dc2626',
    fontWeight: '700',
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  toggleBtn: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: '#f1f5f9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  toggleBtnCompleted: {
    backgroundColor: '#10b981',
    borderColor: '#059669',
  },
  toggleBtnIncomplete: {
    backgroundColor: '#ef4444',
    borderColor: '#dc2626',
  },
  toggleBtnNA: {
    backgroundColor: '#64748b',
    borderColor: '#475569',
  },
  toggleText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
  },
  toggleTextActive: {
    color: '#ffffff',
  },
  footerBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#ffffff',
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
    flexDirection: 'row',
    gap: 12,
  },
  draftBtn: {
    flex: 1,
    backgroundColor: '#f0fdfa',
    borderWidth: 1,
    borderColor: '#ccfbf1',
    borderRadius: 12,
    paddingVertical: 12,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  draftBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0d9488',
  },
  submitBtn: {
    flex: 2,
    backgroundColor: '#0d9488',
    borderRadius: 12,
    paddingVertical: 12,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: '#0d9488',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  submitBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '90%',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0f172a',
    marginBottom: 12,
  },
  modalInput: {
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
    color: '#0f172a',
    marginBottom: 12,
  },
  modalLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  severityRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 16,
  },
  sevButton: {
    flex: 1,
    backgroundColor: '#f1f5f9',
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  sevActive: {
    backgroundColor: '#f59e0b',
  },
  sevHighActive: {
    backgroundColor: '#f97316',
  },
  sevCriticalActive: {
    backgroundColor: '#ef4444',
  },
  sevButtonText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
  },
  sevButtonTextActive: {
    color: '#ffffff',
  },
  photoStrip: {
    marginBottom: 20,
  },
  photoContainer: {
    position: 'relative',
    marginRight: 10,
  },
  photoPreview: {
    width: 80,
    height: 80,
    borderRadius: 10,
  },
  deletePhotoBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: 'rgba(239, 68, 68, 0.9)',
    borderRadius: 10,
    padding: 4,
  },
  cameraTriggerBtn: {
    width: 80,
    height: 80,
    borderRadius: 10,
    backgroundColor: '#f0fdfa',
    borderWidth: 1,
    borderColor: '#ccfbf1',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  cameraTriggerText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#0d9488',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748b',
  },
  modalSaveBtn: {
    flex: 2,
    backgroundColor: '#0d9488',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalSaveText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  cameraScreen: {
    flex: 1,
    backgroundColor: '#000000',
  },
  cameraView: {
    flex: 1,
    justifyContent: 'space-between',
  },
  cameraHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 24,
    paddingTop: 48,
  },
  cameraCloseBtn: {
    padding: 8,
  },
  cameraFlipBtn: {
    padding: 8,
  },
  shutterBar: {
    alignItems: 'center',
    paddingBottom: 48,
  },
  shutterButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#ffffff',
  },
});
