import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Alert,
} from 'react-native';
import { Server, Wifi, CheckCircle2, AlertTriangle, X, RefreshCw, Globe, Check } from 'lucide-react-native';
import {
  getActiveBaseUrl,
  setActiveBaseUrl,
  testServerConnection,
  getApiBaseCandidates,
} from '../constants/api';
import {
  getCustomServerUrl,
  saveCustomServerUrl,
  clearCustomServerUrl,
} from '../constants/secureStore';

export function ServerConfigModal({ visible, onClose, onServerSaved }) {
  const [currentUrl, setCurrentUrl] = useState('');
  const [customInput, setCustomInput] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null); // { success: boolean, message: string }
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      loadSettings();
    }
  }, [visible]);

  const loadSettings = async () => {
    setTestResult(null);
    const custom = await getCustomServerUrl();
    const active = getActiveBaseUrl();
    setCurrentUrl(active);
    setCustomInput(custom || active || 'http://192.168.1.81:5000/api/v1');
  };

  const handleTest = async (urlToTest) => {
    const target = urlToTest || customInput;
    if (!target.trim()) {
      setTestResult({ success: false, message: 'Please enter a server URL to test.' });
      return;
    }

    setTesting(true);
    setTestResult(null);

    const res = await testServerConnection(target.trim());
    setTesting(false);

    if (res.success) {
      setTestResult({
        success: true,
        message: `Connected successfully! Server responded: ${res.data?.status || 'OK'}.`,
        url: res.url,
      });
    } else {
      setTestResult({
        success: false,
        message: `Cannot connect to ${target}.\nError: ${res.message}.\n\nEnsure backend is running (npm start in backend/) and PC is on the same network.`,
      });
    }
  };

  const handleSave = async () => {
    if (!customInput.trim()) {
      Alert.alert('Invalid URL', 'Please enter a valid backend server URL.');
      return;
    }

    setSaving(true);
    let clean = customInput.trim().replace(/\/+$/, '');
    if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
      clean = `http://${clean}`;
    }
    const finalUrl = clean.endsWith('/api/v1') ? clean : `${clean}/api/v1`;

    await saveCustomServerUrl(finalUrl);
    setActiveBaseUrl(finalUrl);
    setSaving(false);

    if (onServerSaved) {
      onServerSaved(finalUrl);
    }

    Alert.alert('Server Saved', `Backend URL set to:\n${finalUrl}`);
    onClose();
  };

  const handleResetToAuto = async () => {
    await clearCustomServerUrl();
    const defaultCandidates = getApiBaseCandidates();
    setActiveBaseUrl(defaultCandidates[0]);
    setCurrentUrl(defaultCandidates[0]);
    setCustomInput(defaultCandidates[0]);
    setTestResult(null);
    Alert.alert('Reset Complete', 'Server discovery reset to automatic candidate list.');
  };

  const applyPreset = (presetUrl) => {
    setCustomInput(presetUrl);
    setTestResult(null);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.content}>
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={styles.iconCircle}>
                <Server size={20} color="#14b8a6" />
              </View>
              <View>
                <Text style={styles.title}>Backend Server Settings</Text>
                <Text style={styles.subtitle}>Configure API host for APK & mobile devices</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color="#94a3b8" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 480 }}>
            {/* Active URL Card */}
            <View style={styles.activeCard}>
              <Text style={styles.activeLabel}>ACTIVE API BASE URL</Text>
              <Text style={styles.activeUrlText} numberOfLines={1}>
                {currentUrl || 'http://192.168.1.81:5000/api/v1'}
              </Text>
            </View>

            {/* Input field */}
            <Text style={styles.inputLabel}>SERVER IP OR HOSTNAME</Text>
            <TextInput
              style={styles.textInput}
              value={customInput}
              onChangeText={setCustomInput}
              placeholder="e.g. http://192.168.1.81:5000/api/v1"
              placeholderTextColor="#64748b"
              autoCapitalize="none"
              autoCorrect={false}
            />

            {/* Quick Presets */}
            <Text style={styles.presetsLabel}>QUICK PRESETS (TAP TO SELECT)</Text>
            <View style={styles.presetRow}>
              <TouchableOpacity
                style={styles.presetChip}
                onPress={() => applyPreset('http://192.168.1.81:5000/api/v1')}
              >
                <Wifi size={13} color="#38bdf8" />
                <Text style={styles.presetChipText}>PC Wi-Fi (192.168.1.81)</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.presetChip}
                onPress={() => applyPreset('http://10.227.24.216:5000/api/v1')}
              >
                <Wifi size={13} color="#2dd4bf" />
                <Text style={styles.presetChipText}>Alt Wi-Fi (10.227.24.216)</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.presetRow}>
              <TouchableOpacity
                style={styles.presetChip}
                onPress={() => applyPreset('http://10.0.2.2:5000/api/v1')}
              >
                <Server size={13} color="#f59e0b" />
                <Text style={styles.presetChipText}>Android Emulator (10.0.2.2)</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.presetChip}
                onPress={() => applyPreset('http://localhost:5000/api/v1')}
              >
                <Globe size={13} color="#a855f7" />
                <Text style={styles.presetChipText}>Localhost:5000</Text>
              </TouchableOpacity>
            </View>

            {/* Test Result Banner */}
            {testResult && (
              <View
                style={[
                  styles.testBanner,
                  testResult.success ? styles.testSuccessBanner : styles.testErrorBanner,
                ]}
              >
                {testResult.success ? (
                  <CheckCircle2 size={18} color="#10b981" style={{ marginTop: 2 }} />
                ) : (
                  <AlertTriangle size={18} color="#ef4444" style={{ marginTop: 2 }} />
                )}
                <Text
                  style={[
                    styles.testBannerText,
                    testResult.success ? styles.testSuccessText : styles.testErrorText,
                  ]}
                >
                  {testResult.message}
                </Text>
              </View>
            )}

            {/* Test Button */}
            <TouchableOpacity
              style={styles.testBtn}
              onPress={() => handleTest()}
              disabled={testing}
              activeOpacity={0.8}
            >
              {testing ? (
                <ActivityIndicator size="small" color="#14b8a6" />
              ) : (
                <>
                  <RefreshCw size={15} color="#14b8a6" />
                  <Text style={styles.testBtnText}>Ping & Test Connection</Text>
                </>
              )}
            </TouchableOpacity>

            {/* Info notice */}
            <View style={styles.guideCard}>
              <Text style={styles.guideTitle}>💡 APK Deployment Tips:</Text>
              <Text style={styles.guideText}>
                1. Start backend: open terminal on your PC and run <Text style={{ color: '#38bdf8' }}>npm start</Text> in the backend directory.
              </Text>
              <Text style={styles.guideText}>
                2. Connect your mobile phone to the same Wi-Fi network as your computer.
              </Text>
              <Text style={styles.guideText}>
                3. If using outside Wi-Fi, you can paste any public ngrok or cloud URL here.
              </Text>
            </View>
          </ScrollView>

          {/* Action Buttons */}
          <View style={styles.actionRow}>
            <TouchableOpacity
              style={styles.resetBtn}
              onPress={handleResetToAuto}
              activeOpacity={0.8}
            >
              <Text style={styles.resetBtnText}>Auto-Detect</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSave}
              disabled={saving}
              activeOpacity={0.85}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Check size={16} color="#ffffff" />
                  <Text style={styles.saveBtnText}>Save & Apply</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 10, 25, 0.85)',
    justifyContent: 'center',
    padding: 16,
  },
  content: {
    backgroundColor: '#0f172a',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#334155',
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 16,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#1e293b',
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: 'rgba(20, 184, 166, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
  },
  subtitle: {
    fontSize: 11,
    color: '#94a3b8',
    marginTop: 1,
  },
  closeBtn: {
    padding: 6,
  },
  activeCard: {
    backgroundColor: '#1e293b',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
    borderLeftWidth: 3,
    borderLeftColor: '#14b8a6',
  },
  activeLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#14b8a6',
    letterSpacing: 0.5,
  },
  activeUrlText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#f8fafc',
    marginTop: 3,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#cbd5e1',
    marginBottom: 6,
    letterSpacing: 0.4,
  },
  textInput: {
    backgroundColor: '#020617',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#475569',
    color: '#ffffff',
    fontSize: 13,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  presetsLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94a3b8',
    marginBottom: 6,
    letterSpacing: 0.4,
  },
  presetRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  presetChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#1e293b',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  presetChipText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#e2e8f0',
    flex: 1,
  },
  testBanner: {
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
    marginBottom: 12,
    borderWidth: 1,
  },
  testSuccessBanner: {
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  testErrorBanner: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderColor: 'rgba(239, 68, 68, 0.35)',
  },
  testBannerText: {
    fontSize: 11.5,
    lineHeight: 16,
    flex: 1,
  },
  testSuccessText: {
    color: '#34d399',
    fontWeight: '600',
  },
  testErrorText: {
    color: '#f87171',
  },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: 'rgba(20, 184, 166, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(20, 184, 166, 0.35)',
    borderRadius: 10,
    paddingVertical: 10,
    marginBottom: 14,
    minHeight: 42,
  },
  testBtnText: {
    color: '#2dd4bf',
    fontSize: 12,
    fontWeight: '700',
  },
  guideCard: {
    backgroundColor: '#020617',
    borderRadius: 10,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  guideTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#f59e0b',
    marginBottom: 4,
  },
  guideText: {
    fontSize: 11,
    color: '#94a3b8',
    lineHeight: 16,
    marginBottom: 3,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
  },
  resetBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 10,
    paddingVertical: 12,
    minHeight: 46,
  },
  resetBtnText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '700',
  },
  saveBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#0d9488',
    borderRadius: 10,
    paddingVertical: 12,
    minHeight: 46,
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});

export default ServerConfigModal;
