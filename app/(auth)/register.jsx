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
  Shield,
  Lock,
  Mail,
  User,
  Phone,
  Briefcase,
  ArrowRight,
  LogIn,
  AlertCircle,
  CheckCircle,
  LayoutDashboard,
  ClipboardCheck,
} from 'lucide-react-native';
import { useAuthStore } from '../../hooks/useAuth';

const DEPARTMENTS = [
  'Infrastructure Operations',
  'Roads & Pavement',
  'Bridge & Structural',
  'Drainage & Culverts',
  'Electrical & Signals',
  'Water & Utilities',
];

export default function RegisterScreen() {
  const router = useRouter();
  const { register, isAuthenticated, isLoading } = useAuthStore();

  const [role, setRole] = useState('supervisor'); // 'supervisor' (Main Monitor) or 'inspector' (User)
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [errorMsg, setErrorMsg] = useState('');
  const [alreadyExists, setAlreadyExists] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated]);

  const handleRegister = async () => {
    setErrorMsg('');
    setAlreadyExists(false);

    if (!name.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Please enter a valid work email address.');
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
      role, // 'supervisor' (Main Monitor) or 'inspector' (User)
    });
    setSubmitting(false);

    if (res.success) {
      // User registered and JWT token saved to SecureStore
      if (res.user?.role === 'supervisor' || role === 'supervisor') {
        router.replace('/(tabs)/monitor');
      } else {
        router.replace('/(tabs)');
      }
    } else {
      if (res.userExists) {
        setAlreadyExists(true);
      }
      setErrorMsg(res.message);
    }
  };

  const navigateToLogin = () => {
    router.push({
      pathname: '/(auth)/login',
      params: email ? { prefillEmail: email.trim().toLowerCase() } : {},
    });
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
            <Text style={styles.roleText}>
              {role === 'supervisor' ? 'MAIN MONITOR REGISTRATION' : 'FIELD USER REGISTRATION'}
            </Text>
          </View>
        </View>

        {/* Register Card */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Create FieldLog Account</Text>
          <Text style={styles.cardSubHeader}>
            Choose your operational dashboard role to access the Main Monitor or Field User Terminal.
          </Text>

          {/* User Already Exists Banner */}
          {alreadyExists ? (
            <View style={styles.alreadyExistsBanner}>
              <View style={styles.alreadyExistsHeader}>
                <AlertCircle size={20} color="#f59e0b" />
                <Text style={styles.alreadyExistsTitle}>Account Already Registered</Text>
              </View>
              <Text style={styles.alreadyExistsText}>
                An account with this email address already exists in the system.
              </Text>
              <TouchableOpacity
                style={styles.signInDirectButton}
                onPress={navigateToLogin}
                activeOpacity={0.85}
              >
                <LogIn size={16} color="#ffffff" />
                <Text style={styles.signInDirectButtonText}>Go to Sign In Page</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Error Message */}
          {errorMsg && !alreadyExists ? (
            <View style={styles.errorContainer}>
              <AlertCircle size={16} color="#ef4444" style={{ marginRight: 6 }} />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {/* DASHBOARD ROLE SELECTOR (2 DASHBOARDS) */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>CHOOSE YOUR DASHBOARD ROLE</Text>
            <View style={styles.roleSelectorGrid}>
              {/* Option 1: Main Monitor */}
              <TouchableOpacity
                style={[styles.roleCard, role === 'supervisor' && styles.roleCardActive]}
                onPress={() => setRole('supervisor')}
                activeOpacity={0.85}
              >
                <View style={[styles.roleIconBadge, role === 'supervisor' && styles.roleIconBadgeActive]}>
                  <LayoutDashboard size={20} color={role === 'supervisor' ? '#ffffff' : '#14b8a6'} />
                </View>
                <Text style={[styles.roleCardTitle, role === 'supervisor' && styles.roleCardTitleActive]}>
                  Main Monitor
                </Text>
                <Text style={styles.roleCardSubtitle}>
                  Supervisor command center, team roster, task dispatch & report review.
                </Text>
              </TouchableOpacity>

              {/* Option 2: User Dashboard */}
              <TouchableOpacity
                style={[styles.roleCard, role === 'inspector' && styles.roleCardActive]}
                onPress={() => setRole('inspector')}
                activeOpacity={0.85}
              >
                <View style={[styles.roleIconBadge, role === 'inspector' && styles.roleIconBadgeActive]}>
                  <ClipboardCheck size={20} color={role === 'inspector' ? '#ffffff' : '#14b8a6'} />
                </View>
                <Text style={[styles.roleCardTitle, role === 'inspector' && styles.roleCardTitleActive]}>
                  User Dashboard
                </Text>
                <Text style={styles.roleCardSubtitle}>
                  Field inspector terminal, checklist logging, GPS evidence & offline sync.
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Full Name */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>FULL NAME</Text>
            <View style={styles.inputWrapper}>
              <User size={18} color="#94a3b8" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder={role === 'supervisor' ? 'e.g. Alex Morgan (Supervisor)' : 'e.g. Jordan Rivera (Inspector)'}
                placeholderTextColor="#64748b"
                value={name}
                onChangeText={setName}
                autoCapitalize="words"
              />
            </View>
          </View>

          {/* Work Email */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>WORK EMAIL ADDRESS</Text>
            <View style={styles.inputWrapper}>
              <Mail size={18} color="#94a3b8" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder={role === 'supervisor' ? 'supervisor@fieldlog.org' : 'inspector@fieldlog.org'}
                placeholderTextColor="#64748b"
                value={email}
                onChangeText={(val) => {
                  setEmail(val);
                  setAlreadyExists(false);
                }}
                autoCapitalize="none"
                keyboardType="email-address"
              />
            </View>
          </View>

          {/* Department Selection */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>DEPARTMENT / DIVISION</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.deptScroll}
            >
              {DEPARTMENTS.map((dept) => {
                const isSelected = department === dept;
                return (
                  <TouchableOpacity
                    key={dept}
                    style={[styles.deptChip, isSelected && styles.deptChipActive]}
                    onPress={() => setDepartment(dept)}
                    activeOpacity={0.8}
                  >
                    <Briefcase
                      size={12}
                      color={isSelected ? '#ffffff' : '#94a3b8'}
                      style={{ marginRight: 4 }}
                    />
                    <Text style={[styles.deptChipText, isSelected && styles.deptChipTextActive]}>
                      {dept}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Contact Phone (Optional) */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>CONTACT PHONE (OPTIONAL)</Text>
            <View style={styles.inputWrapper}>
              <Phone size={18} color="#94a3b8" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="+1 (555) 019-2834"
                placeholderTextColor="#64748b"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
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
              />
            </View>
          </View>

          {/* Submit Button */}
          <TouchableOpacity
            style={styles.submitButton}
            onPress={handleRegister}
            disabled={submitting || isLoading}
            activeOpacity={0.85}
          >
            {submitting ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <View style={styles.buttonContent}>
                <Text style={styles.submitButtonText}>
                  Register as {role === 'supervisor' ? 'Main Monitor' : 'Field User'}
                </Text>
                <ArrowRight size={18} color="#ffffff" />
              </View>
            )}
          </TouchableOpacity>

          {/* Divider */}
          <View style={styles.dividerContainer}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>ALREADY REGISTERED?</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Option: Sign In if user already exists */}
          <TouchableOpacity
            style={styles.switchAuthButton}
            onPress={navigateToLogin}
            activeOpacity={0.85}
          >
            <LogIn size={18} color="#14b8a6" style={{ marginRight: 8 }} />
            <Text style={styles.switchAuthText}>
              Already have an account? <Text style={styles.switchAuthHighlight}>Sign In</Text>
            </Text>
          </TouchableOpacity>
        </View>

        {/* Security & Offline Session Notice */}
        <View style={styles.securityNotice}>
          <CheckCircle size={14} color="#10b981" style={{ marginRight: 6 }} />
          <Text style={styles.securityText}>
            Secured with bcrypt password hashing & persistent JWT storage.
          </Text>
        </View>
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
    padding: 20,
    paddingTop: 44,
    paddingBottom: 40,
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoBadge: {
    width: 60,
    height: 60,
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
  card: {
    backgroundColor: '#111d3d',
    borderRadius: 20,
    padding: 20,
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
    marginBottom: 16,
    lineHeight: 18,
  },
  roleSelectorGrid: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  roleCard: {
    flex: 1,
    backgroundColor: '#0b1329',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#1e293b',
    padding: 12,
  },
  roleCardActive: {
    borderColor: '#14b8a6',
    backgroundColor: 'rgba(20, 184, 166, 0.12)',
  },
  roleIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(20, 184, 166, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  roleIconBadgeActive: {
    backgroundColor: '#0d9488',
  },
  roleCardTitle: {
    color: '#e2e8f0',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 4,
  },
  roleCardTitleActive: {
    color: '#2dd4bf',
  },
  roleCardSubtitle: {
    color: '#64748b',
    fontSize: 10,
    lineHeight: 14,
  },
  alreadyExistsBanner: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderWidth: 1,
    borderColor: '#f59e0b',
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  alreadyExistsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  alreadyExistsTitle: {
    color: '#fbbf24',
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 8,
  },
  alreadyExistsText: {
    color: '#fef3c7',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 12,
  },
  signInDirectButton: {
    backgroundColor: '#d97706',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    gap: 8,
  },
  signInDirectButtonText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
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
    flex: 1,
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
  deptScroll: {
    paddingVertical: 2,
    gap: 8,
  },
  deptChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0b1329',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  deptChipActive: {
    backgroundColor: '#0d9488',
    borderColor: '#14b8a6',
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
