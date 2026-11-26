import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Shield, Lock, Mail, Fingerprint, ArrowRight, UserPlus, CheckCircle, Server } from 'lucide-react-native';
import { useAuthStore } from '../../hooks/useAuth';
import ServerConfigModal from '../../components/ServerConfigModal';

export default function LoginScreen() {
  const router = useRouter();
  const { prefillEmail } = useLocalSearchParams();
  const {
    user,
    login,
    loginWithBiometrics,
    isAuthenticated,
    isLoading,
    hasSavedBiometricAccount,
  } = useAuthStore();

  const [email, setEmail] = useState(prefillEmail ? String(prefillEmail) : 'jordan.rivera@fieldlog.org');
  const [password, setPassword] = useState('FieldLog2026!');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverModalVisible, setServerModalVisible] = useState(false);

  useEffect(() => {
    if (prefillEmail) {
      setEmail(String(prefillEmail));
      setPassword('');
    }
  }, [prefillEmail]);

  useEffect(() => {
    if (isAuthenticated) {
      if (user?.role === 'supervisor') {
        router.replace('/(tabs)/monitor');
      } else {
        router.replace('/(tabs)');
      }
    }
  }, [isAuthenticated, user]);

  const handleLogin = async () => {
    if (!email || !password) {
      setErrorMsg('Please enter both your email address and password.');
      return;
    }

    setErrorMsg('');
    setSubmitting(true);
    const res = await login(email.trim().toLowerCase(), password);
    setSubmitting(false);

    if (res.success) {
      if (res.user?.role === 'supervisor') {
        router.replace('/(tabs)/monitor');
      } else {
        router.replace('/(tabs)');
      }
    } else {
      setErrorMsg(res.message);
    }
  };

  const handleBiometricUnlock = async () => {
    setSubmitting(true);
    const res = await loginWithBiometrics();
    setSubmitting(false);

    if (res.success) {
      if (res.user?.role === 'supervisor') {
        router.replace('/(tabs)/monitor');
      } else {
        router.replace('/(tabs)');
      }
    } else {
      Alert.alert('Biometric Unlock', res.message);
    }
  };

  const selectDemoInspector = (inspectorEmail) => {
    setEmail(inspectorEmail);
    setPassword('FieldLog2026!');
    setErrorMsg('');
  };

  const navigateToRegister = () => {
    router.push('/(auth)/register');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.keyboardContainer}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Top Server Config Link */}
        <TouchableOpacity
          style={styles.serverSettingsBtn}
          onPress={() => setServerModalVisible(true)}
          activeOpacity={0.8}
        >
          <Server size={14} color="#2dd4bf" />
          <Text style={styles.serverSettingsBtnText}>Server IP Settings</Text>
        </TouchableOpacity>

        {/* Brand Header */}
        <View style={styles.brandContainer}>
          <View style={styles.logoBadge}>
            <Shield size={36} color="#ffffff" />
          </View>
          <Text style={styles.brandTitle}>
            Field<Text style={styles.brandAccent}>Log</Text>
          </Text>
          <Text style={styles.brandTagline}>Inspect Anywhere. Record Everything. Stay Connected.</Text>
          <View style={styles.roleChip}>
            <Text style={styles.roleText}>INSPECTOR FIELD TERMINAL</Text>
          </View>
        </View>

        {/* Login Card */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Field Personnel Sign In</Text>
          <Text style={styles.cardSubHeader}>
            Sign in once to maintain your session with hardware-backed JWT storage.
          </Text>

          {errorMsg ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{errorMsg}</Text>
              {errorMsg.toLowerCase().includes('connect') || errorMsg.toLowerCase().includes('server') ? (
                <TouchableOpacity
                  style={styles.errorConfigBtn}
                  onPress={() => setServerModalVisible(true)}
                  activeOpacity={0.8}
                >
                  <Server size={14} color="#fca5a5" />
                  <Text style={styles.errorConfigBtnText}>Configure Server IP / Host</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}

          {/* Email Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>WORK EMAIL</Text>
            <View style={styles.inputWrapper}>
              <Mail size={18} color="#94a3b8" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="inspector@fieldlog.org"
                placeholderTextColor="#64748b"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>
          </View>

          {/* Password Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>PASSWORD</Text>
            <View style={styles.inputWrapper}>
              <Lock size={18} color="#94a3b8" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="••••••••••••"
                placeholderTextColor="#64748b"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />
            </View>
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={styles.submitButton}
            onPress={handleLogin}
            disabled={submitting || isLoading}
            activeOpacity={0.85}
          >
            {submitting ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <View style={styles.buttonContent}>
                <Text style={styles.submitButtonText}>Sign In to Terminal</Text>
                <ArrowRight size={18} color="#ffffff" />
              </View>
            )}
          </TouchableOpacity>

          {/* Biometric Quick Unlock (Native Feature 7) */}
          <TouchableOpacity
            style={[
              styles.biometricButton,
              hasSavedBiometricAccount && styles.biometricButtonSaved,
            ]}
            onPress={handleBiometricUnlock}
            activeOpacity={0.8}
            disabled={submitting || isLoading}
          >
            <Fingerprint size={20} color={hasSavedBiometricAccount ? '#2dd4bf' : '#14b8a6'} />
            <Text
              style={[
                styles.biometricButtonText,
                hasSavedBiometricAccount && styles.biometricButtonTextSaved,
              ]}
            >
              {hasSavedBiometricAccount
                ? '⚡ Fast Unlock with Biometrics (Face/Fingerprint)'
                : 'Unlock with Biometrics (Face/Fingerprint)'}
            </Text>
          </TouchableOpacity>

          {/* Option: Switch to Register */}
          <View style={styles.dividerContainer}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>NEW PERSONNEL?</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity
            style={styles.switchAuthButton}
            onPress={navigateToRegister}
            activeOpacity={0.85}
          >
            <UserPlus size={18} color="#14b8a6" style={{ marginRight: 8 }} />
            <Text style={styles.switchAuthText}>
              Don't have an account? <Text style={styles.switchAuthHighlight}>Create Account</Text>
            </Text>
          </TouchableOpacity>

          {/* Fast Test Selector Bar */}
          <View style={styles.demoSection}>
            <Text style={styles.demoTitle}>QUICK LOGIN PRESETS</Text>
            <View style={styles.demoButtonsContainer}>
              <TouchableOpacity
                style={[styles.demoButton, styles.demoButtonSupervisor]}
                onPress={() => selectDemoInspector('supervisor@fieldlog.org')}
              >
                <Text style={styles.demoButtonSupervisorText}>Alex Morgan (Main Monitor / Supervisor)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.demoButton}
                onPress={() => selectDemoInspector('jordan.rivera@fieldlog.org')}
              >
                <Text style={styles.demoButtonText}>Jordan Rivera (User / Field Inspector)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.demoButton}
                onPress={() => selectDemoInspector('samira.patel@fieldlog.org')}
              >
                <Text style={styles.demoButtonText}>Samira Patel (Drainage Inspector)</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Security Notice */}
        <View style={styles.securityNotice}>
          <CheckCircle size={14} color="#10b981" style={{ marginRight: 6 }} />
          <Text style={styles.securityText}>
            Secured with bcrypt password hashing and persistent JWT authentication.
          </Text>
        </View>

        <ServerConfigModal
          visible={serverModalVisible}
          onClose={() => setServerModalVisible(false)}
          onServerSaved={() => setErrorMsg('')}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
    backgroundColor: '#0b1329',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    paddingTop: 48,
    paddingBottom: 40,
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: '#0d9488',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    shadowColor: '#14b8a6',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  brandTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.5,
  },
  brandAccent: {
    color: '#14b8a6',
  },
  brandTagline: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 4,
    textAlign: 'center',
  },
  roleChip: {
    backgroundColor: 'rgba(20, 184, 166, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(20, 184, 166, 0.3)',
    marginTop: 10,
  },
  roleText: {
    color: '#2dd4bf',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  serverSettingsBtn: {
    alignSelf: 'flex-end',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(20, 184, 166, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(45, 212, 191, 0.4)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    marginBottom: 12,
  },
  serverSettingsBtnText: {
    color: '#2dd4bf',
    fontSize: 12,
    fontWeight: '700',
  },
  card: {
    backgroundColor: '#111d3d',
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.06)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 24,
    elevation: 10,
  },
  cardHeader: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 4,
  },
  cardSubHeader: {
    fontSize: 12,
    color: '#94a3b8',
    marginBottom: 18,
    lineHeight: 18,
  },
  errorContainer: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: '#f87171',
    fontSize: 12,
    fontWeight: '500',
  },
  errorConfigBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 8,
    paddingVertical: 7,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
    borderRadius: 8,
  },
  errorConfigBtnText: {
    color: '#fca5a5',
    fontSize: 12,
    fontWeight: '700',
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94a3b8',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0b1329',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: 46,
    color: '#ffffff',
    fontSize: 14,
  },
  submitButton: {
    backgroundColor: '#0d9488',
    borderRadius: 12,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    shadowColor: '#14b8a6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  biometricButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#14b8a6',
    backgroundColor: 'rgba(20, 184, 166, 0.08)',
    gap: 8,
  },
  biometricButtonSaved: {
    borderColor: '#2dd4bf',
    backgroundColor: 'rgba(45, 212, 191, 0.15)',
  },
  biometricButtonText: {
    color: '#2dd4bf',
    fontSize: 12,
    fontWeight: '600',
  },
  biometricButtonTextSaved: {
    color: '#ffffff',
    fontWeight: '700',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 18,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#1e293b',
  },
  dividerText: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
    marginHorizontal: 12,
  },
  switchAuthButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(20, 184, 166, 0.35)',
    backgroundColor: 'rgba(20, 184, 166, 0.08)',
  },
  switchAuthText: {
    color: '#94a3b8',
    fontSize: 13,
  },
  switchAuthHighlight: {
    color: '#14b8a6',
    fontWeight: '700',
  },
  demoSection: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
  },
  demoTitle: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 1,
    marginBottom: 8,
  },
  demoButtonsContainer: {
    flexDirection: 'column',
    gap: 6,
  },
  demoButton: {
    backgroundColor: '#0b1329',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  demoButtonSupervisor: {
    borderColor: '#0d9488',
    backgroundColor: 'rgba(13, 148, 136, 0.15)',
  },
  demoButtonSupervisorText: {
    color: '#2dd4bf',
    fontSize: 11,
    fontWeight: '700',
  },
  demoButtonText: {
    color: '#94a3b8',
    fontSize: 11,
  },
  securityNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    paddingHorizontal: 16,
  },
  securityText: {
    color: '#64748b',
    fontSize: 11,
    textAlign: 'center',
    flex: 1,
  },
});
