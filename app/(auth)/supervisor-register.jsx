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
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Activity,
  Lock,
  Mail,
  User,
  Phone,
  Briefcase,
  ArrowRight,
  ShieldAlert,
  ArrowLeft,
  ShieldCheck,
  Server,
} from 'lucide-react-native';
import { useAuthStore } from '../../hooks/useAuth';
import ServerConfigModal from '../../components/ServerConfigModal';

const DIVISIONS = [
  'Central Operations Management',
  'Civil Infrastructure Command',
  'Highways & Arterial Roads',
  'Public Works & Safety Board',
  'Emergency Structural Response',
];

export default function SupervisorRegisterScreen() {
  const router = useRouter();
  const { register, isAuthenticated, isLoading } = useAuthStore();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState(DIVISIONS[0]);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [serverModalVisible, setServerModalVisible] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace('/(tabs)/monitor');
    }
  }, [isAuthenticated]);

  const handleRegister = async () => {
    setErrorMsg('');

    if (!name.trim()) {
      setErrorMsg('Please enter your full supervisor name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid supervisor email address.');
      return;
    }
    if (!password || password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match. Please verify and re-enter.');
      return;
    }

    setSubmitting(true);
    const res = await register({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      phone: phone.trim(),
      department,
      role: 'supervisor', // Strictly bound to supervisor role
    });
    setSubmitting(false);

    if (res.success) {
      router.replace('/(tabs)/monitor');
    } else {
      setErrorMsg(res.message || 'Supervisor registration failed.');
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
            <ArrowLeft size={16} color="#38bdf8" />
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
            <Server size={14} color="#38bdf8" />
            <Text style={styles.serverSettingsBtnText}>Server IP</Text>
          </TouchableOpacity>
        </View>

        {/* Brand Header */}
        <View style={styles.brandContainer}>
          <View style={styles.logoBadge} accessible={false}>
            <Activity size={34} color="#ffffff" />
          </View>
          <View style={styles.roleTag}>
            <Text style={styles.roleTagText}>COMMAND SUPERVISOR OPERATIONS</Text>
          </View>
          <Text style={styles.brandTitle} accessibilityRole="header">
            Supervisor Registration
          </Text>
          <Text style={styles.brandTagline}>
            Create authorized supervisor credentials to access citywide dispatching & report certification.
          </Text>
        </View>

        {/* Registration Form Card */}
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

          {/* Full Name */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>OFFICIAL SUPERVISOR NAME</Text>
            <View style={styles.inputWrapper}>
              <User size={18} color="#94a3b8" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="e.g. Alex Morgan"
                placeholderTextColor="#64748b"
                value={name}
                onChangeText={setName}
                accessible={true}
                accessibilityLabel="Supervisor full name"
              />
            </View>
          </View>

          {/* Work Email */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>OFFICIAL WORK EMAIL</Text>
            <View style={styles.inputWrapper}>
              <Mail size={18} color="#94a3b8" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="supervisor@fieldlog.org"
                placeholderTextColor="#64748b"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                accessible={true}
                accessibilityLabel="Supervisor email address"
              />
            </View>
          </View>

          {/* Operations Division Selection */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>COMMAND & OPERATIONS DIVISION</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.deptRow}>
              {DIVISIONS.map((div) => {
                const isSelected = department === div;
                return (
                  <TouchableOpacity
                    key={div}
                    style={[styles.deptChip, isSelected && styles.deptChipActive]}
                    onPress={() => setDepartment(div)}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={`Division: ${div}`}
                    accessibilityState={{ selected: isSelected }}
                  >
                    <Text style={[styles.deptChipText, isSelected && styles.deptChipTextActive]}>
                      {div}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Phone */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>OPERATIONS DISPATCH PHONE (OPTIONAL)</Text>
            <View style={styles.inputWrapper}>
              <Phone size={18} color="#94a3b8" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="+1 (555) 019-2834"
                placeholderTextColor="#64748b"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                accessible={true}
                accessibilityLabel="Operations phone number"
              />
            </View>
          </View>

          {/* Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>PASSWORD (MIN 6 CHARACTERS)</Text>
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

          {/* Confirm Password */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>CONFIRM PASSWORD</Text>
            <View style={styles.inputWrapper}>
              <Lock size={18} color="#94a3b8" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="••••••••••••"
                placeholderTextColor="#64748b"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
                accessible={true}
                accessibilityLabel="Confirm password"
              />
            </View>
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={styles.submitButton}
            onPress={handleRegister}
            disabled={submitting || isLoading}
            activeOpacity={0.85}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Create Command Supervisor Account"
          >
            {submitting ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <View style={styles.buttonContent}>
                <Text style={styles.submitButtonText}>Register as Command Supervisor</Text>
                <ArrowRight size={18} color="#ffffff" />
              </View>
            )}
          </TouchableOpacity>

          {/* Link back to login */}
          <TouchableOpacity
            style={styles.switchAuthButton}
            onPress={() => router.push('/(auth)/supervisor-login')}
            activeOpacity={0.85}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Already have supervisor account? Sign in"
          >
            <Text style={styles.switchAuthText}>
              Already registered? <Text style={styles.switchAuthHighlight}>Sign In to Command Center</Text>
            </Text>
          </TouchableOpacity>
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
    backgroundColor: 'rgba(2, 132, 199, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.4)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    minHeight: 36,
  },
  serverSettingsBtnText: {
    color: '#38bdf8',
    fontSize: 12,
    fontWeight: '700',
  },
  backButtonText: {
    color: '#38bdf8',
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
    backgroundColor: '#0284c7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    shadowColor: '#0284c7',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  roleTag: {
    backgroundColor: 'rgba(2, 132, 199, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(2, 132, 199, 0.3)',
    marginBottom: 8,
  },
  roleTagText: {
    color: '#38bdf8',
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
    borderColor: 'rgba(2, 132, 199, 0.3)',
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
  deptRow: {
    flexDirection: 'row',
    marginTop: 4,
  },
  deptChip: {
    backgroundColor: '#0b1329',
    borderWidth: 1,
    borderColor: '#1e293b',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 8,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  deptChipActive: {
    backgroundColor: '#0284c7',
    borderColor: '#38bdf8',
  },
  deptChipText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
  },
  deptChipTextActive: {
    color: '#ffffff',
    fontWeight: '700',
  },
  submitButton: {
    backgroundColor: '#0284c7',
    borderRadius: 12,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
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
  switchAuthButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    marginTop: 12,
    minHeight: 44,
  },
  switchAuthText: {
    color: '#94a3b8',
    fontSize: 12,
    fontWeight: '600',
  },
  switchAuthHighlight: {
    color: '#38bdf8',
    fontWeight: '800',
  },
});
