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
import { useRouter } from 'expo-router';
import {
  ClipboardList,
  Lock,
  Mail,
  Fingerprint,
  ArrowRight,
  UserPlus,
  ShieldAlert,
  ArrowLeft,
  HardDrive,
  Camera,
  Server,
} from 'lucide-react-native';
import { useAuthStore } from '../../hooks/useAuth';
import ServerConfigModal from '../../components/ServerConfigModal';

export default function InspectorLoginScreen() {
  const router = useRouter();
  const {
    user,
    login,
    loginWithBiometrics,
    isAuthenticated,
    isLoading,
    hasSavedBiometricAccount,
  } = useAuthStore();

  const [email, setEmail] = useState('jordan.rivera@fieldlog.org');
  const [password, setPassword] = useState('FieldLog2026!');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverModalVisible, setServerModalVisible] = useState(false);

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
      setErrorMsg('Please enter both your work email and password.');
      return;
    }

    setErrorMsg('');
    setSubmitting(true);
    const res = await login(email.trim().toLowerCase(), password);
    setSubmitting(false);

    if (res.success) {
      if (res.user?.role === 'supervisor') {
        Alert.alert(
          'Supervisor Account Detected',
          'This account has Supervisor privileges. Redirecting to Command Supervisor Center.',
          [{ text: 'OK', onPress: () => router.replace('/(tabs)/monitor') }]
        );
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
        {/* Navigation Bar */}
        <View style={styles.navBarRow}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.replace('/(auth)')}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Back to portal selector"
          >
            <ArrowLeft size={16} color="#2dd4bf" />
            <Text style={styles.backButtonText}>All Portals</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.serverSettingsBtn}
            onPress={() => setServerModalVisible(true)}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Server connection settings"
          >
            <Server size={14} color="#2dd4bf" />
            <Text style={styles.serverSettingsBtnText}>Server IP</Text>
          </TouchableOpacity>
        </View>

        {/* Brand Header */}
        <View style={styles.brandContainer}>
          <View style={styles.logoBadge} accessible={false}>
            <ClipboardList size={34} color="#ffffff" />
          </View>
          <View style={styles.roleTag}>
            <Text style={styles.roleTagText}>FIELD INSPECTOR TERMINAL</Text>
          </View>
          <Text style={styles.brandTitle} accessibilityRole="header">
            Inspector Sign In
          </Text>
          <Text style={styles.brandTagline}>
            Sign in to execute on-site checklists, capture evidence, and sync offline drafts.
          </Text>
        </View>

        {/* Login Card */}
        <View style={styles.card}>
          {errorMsg ? (
            <View style={styles.errorContainer} accessible={true} accessibilityRole="alert">
              <View style={styles.errorHeaderRow}>
                <ShieldAlert size={16} color="#ef4444" style={{ marginRight: 6 }} />
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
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
            <Text style={styles.inputLabel}>INSPECTOR WORK EMAIL</Text>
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
                accessible={true}
                accessibilityLabel="Inspector email address"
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
                accessible={true}
                accessibilityLabel="Password"
              />
            </View>
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={styles.submitButton}
            onPress={handleLogin}
            disabled={submitting || isLoading}
            activeOpacity={0.85}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Sign in to Field Inspector Terminal"
          >
            {submitting ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <View style={styles.buttonContent}>
                <Text style={styles.submitButtonText}>Enter Inspector Terminal</Text>
                <ArrowRight size={18} color="#ffffff" />
              </View>
            )}
          </TouchableOpacity>

          {/* Biometric Quick Unlock */}
          <TouchableOpacity
            style={[
              styles.biometricButton,
              hasSavedBiometricAccount && styles.biometricButtonSaved,
            ]}
            onPress={handleBiometricUnlock}
            activeOpacity={0.8}
            disabled={submitting || isLoading}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Unlock with Biometrics"
          >
            <Fingerprint size={20} color={hasSavedBiometricAccount ? '#2dd4bf' : '#14b8a6'} />
            <Text
              style={[
                styles.biometricButtonText,
                hasSavedBiometricAccount && styles.biometricButtonTextSaved,
              ]}
            >
              {hasSavedBiometricAccount
                ? '⚡ Fast Unlock with Biometrics'
                : 'Unlock with Biometrics (Fingerprint/Face)'}
            </Text>
          </TouchableOpacity>

          {/* Switch to Register Inspector */}
          <View style={styles.dividerContainer}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>NEW FIELD INSPECTOR?</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity
            style={styles.switchAuthButton}
            onPress={() => router.push('/(auth)/inspector-register')}
            activeOpacity={0.85}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Create new inspector account"
          >
            <UserPlus size={16} color="#14b8a6" style={{ marginRight: 8 }} />
            <Text style={styles.switchAuthText}>
              Need an inspector account? <Text style={styles.switchAuthHighlight}>Sign Up</Text>
            </Text>
          </TouchableOpacity>

          {/* Preset Demo Accounts */}
          <View style={styles.demoSection}>
            <Text style={styles.demoTitle}>PRESET DEMO INSPECTOR CREDENTIALS</Text>
            <TouchableOpacity
              style={styles.demoButton}
              onPress={() => {
                setEmail('jordan.rivera@fieldlog.org');
                setPassword('FieldLog2026!');
              }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Fill demo credentials for Jordan Rivera (Roads Inspector)"
            >
              <Text style={styles.demoButtonText}>Jordan Rivera (Roadways & Pavement)</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.demoButton}
              onPress={() => {
                setEmail('samira.patel@fieldlog.org');
                setPassword('FieldLog2026!');
              }}
              accessible={true}
              accessibilityRole="button"
              accessibilityLabel="Fill demo credentials for Samira Patel (Drainage Inspector)"
            >
              <Text style={styles.demoButtonText}>Samira Patel (Drainage & Culverts)</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Switch Portal Link */}
        <TouchableOpacity
          style={styles.switchPortalLink}
          onPress={() => router.push('/(auth)/supervisor-login')}
          activeOpacity={0.8}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Switch to Command Supervisor Sign In page"
        >
          <Text style={styles.switchPortalLinkText}>
            Operations Manager or Supervisor? <Text style={{ color: '#38bdf8', fontWeight: '700' }}>Supervisor Center →</Text>
          </Text>
        </TouchableOpacity>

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
    padding: 20,
    paddingTop: 24,
    paddingBottom: 40,
  },
  navBarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    minHeight: 44,
  },
  serverSettingsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(20, 184, 166, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(45, 212, 191, 0.4)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    minHeight: 36,
  },
  serverSettingsBtnText: {
    color: '#2dd4bf',
    fontSize: 12,
    fontWeight: '700',
  },
  backButtonText: {
    color: '#2dd4bf',
    fontSize: 13,
    fontWeight: '700',
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoBadge: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: '#0d9488',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    shadowColor: '#14b8a6',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  roleTag: {
    backgroundColor: 'rgba(20, 184, 166, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(20, 184, 166, 0.3)',
    marginBottom: 8,
  },
  roleTagText: {
    color: '#2dd4bf',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#ffffff',
  },
  brandTagline: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 4,
    textAlign: 'center',
    paddingHorizontal: 12,
    lineHeight: 16,
  },
  card: {
    backgroundColor: '#111d3d',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(20, 184, 166, 0.3)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
    elevation: 4,
  },
  errorContainer: {
    flexDirection: 'column',
    alignItems: 'stretch',
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 8,
    padding: 10,
    marginBottom: 14,
  },
  errorHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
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
  errorText: {
    color: '#f87171',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0b1329',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
    paddingHorizontal: 12,
    minHeight: 48,
  },
  inputIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    color: '#ffffff',
    fontSize: 14,
    paddingVertical: 10,
  },
  submitButton: {
    backgroundColor: '#0d9488',
    borderRadius: 12,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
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
  },
  biometricButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0b1329',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
    paddingVertical: 12,
    minHeight: 48,
    marginTop: 10,
  },
  biometricButtonSaved: {
    borderColor: '#14b8a6',
    backgroundColor: 'rgba(20, 184, 166, 0.08)',
  },
  biometricButtonText: {
    color: '#14b8a6',
    fontSize: 12,
    fontWeight: '700',
  },
  biometricButtonTextSaved: {
    color: '#2dd4bf',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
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
    marginHorizontal: 10,
  },
  switchAuthButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0b1329',
    borderRadius: 10,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#1e293b',
    minHeight: 46,
  },
  switchAuthText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },
  switchAuthHighlight: {
    color: '#14b8a6',
    fontWeight: '800',
  },
  demoSection: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#1e293b',
  },
  demoTitle: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  demoButton: {
    backgroundColor: '#0b1329',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#1e293b',
    minHeight: 42,
    justifyContent: 'center',
  },
  demoButtonText: {
    color: '#cbd5e1',
    fontSize: 12,
    fontWeight: '600',
  },
  switchPortalLink: {
    alignItems: 'center',
    marginTop: 18,
    padding: 10,
    minHeight: 44,
  },
  switchPortalLinkText: {
    color: '#94a3b8',
    fontSize: 12,
  },
});
