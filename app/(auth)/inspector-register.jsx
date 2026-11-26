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
  ClipboardList,
  Lock,
  Mail,
  User,
  Phone,
  Briefcase,
  ArrowRight,
  ShieldAlert,
  ArrowLeft,
  CheckCircle2,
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

export default function InspectorRegisterScreen() {
  const router = useRouter();
  const { register, isAuthenticated, isLoading } = useAuthStore();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [department, setDepartment] = useState(DEPARTMENTS[1]); // Roads & Pavement default
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated]);

  const handleRegister = async () => {
    setErrorMsg('');

    if (!name.trim()) {
      setErrorMsg('Please enter your full inspector name.');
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
      role: 'inspector', // Strictly bound to inspector role
    });
    setSubmitting(false);

    if (res.success) {
      router.replace('/(tabs)');
    } else {
      setErrorMsg(res.message || 'Registration failed.');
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

        {/* Brand Header */}
        <View style={styles.brandContainer}>
          <View style={styles.logoBadge} accessible={false}>
            <ClipboardList size={34} color="#ffffff" />
          </View>
          <View style={styles.roleTag}>
            <Text style={styles.roleTagText}>FIELD INSPECTOR TERMINAL</Text>
          </View>
          <Text style={styles.brandTitle} accessibilityRole="header">
            Inspector Registration
          </Text>
          <Text style={styles.brandTagline}>
            Create your field personnel credentials to access safety checklists & offline evidence tools.
          </Text>
        </View>

        {/* Registration Form Card */}
        <View style={styles.card}>
          {errorMsg ? (
            <View style={styles.errorContainer} accessible={true} accessibilityRole="alert">
              <ShieldAlert size={16} color="#ef4444" style={{ marginRight: 6 }} />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {/* Full Name */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>FULL INSPECTOR NAME</Text>
            <View style={styles.inputWrapper}>
              <User size={18} color="#94a3b8" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="e.g. Jordan Rivera"
                placeholderTextColor="#64748b"
                value={name}
                onChangeText={setName}
                accessible={true}
                accessibilityLabel="Full inspector name"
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
                placeholder="jordan.rivera@fieldlog.org"
                placeholderTextColor="#64748b"
                value={email}
                onChangeText={setEmail}
                autoCapitalize="none"
                keyboardType="email-address"
                accessible={true}
                accessibilityLabel="Work email address"
              />
            </View>
          </View>

          {/* Department Selection */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>OPERATIONAL FIELD DIVISION</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.deptRow}>
              {DEPARTMENTS.map((dept) => {
                const isSelected = department === dept;
                return (
                  <TouchableOpacity
                    key={dept}
                    style={[styles.deptChip, isSelected && styles.deptChipActive]}
                    onPress={() => setDepartment(dept)}
                    accessible={true}
                    accessibilityRole="button"
                    accessibilityLabel={`Division: ${dept}`}
                    accessibilityState={{ selected: isSelected }}
                  >
                    <Text style={[styles.deptChipText, isSelected && styles.deptChipTextActive]}>
                      {dept}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* Phone */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>CONTACT PHONE (OPTIONAL)</Text>
            <View style={styles.inputWrapper}>
              <Phone size={18} color="#94a3b8" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="+1 (555) 742-9912"
                placeholderTextColor="#64748b"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                accessible={true}
                accessibilityLabel="Contact phone number"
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
            accessibilityLabel="Create Field Inspector Account"
          >
            {submitting ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <View style={styles.buttonContent}>
                <Text style={styles.submitButtonText}>Register as Field Inspector</Text>
                <ArrowRight size={18} color="#ffffff" />
              </View>
            )}
          </TouchableOpacity>

          {/* Link back to login */}
          <TouchableOpacity
            style={styles.switchAuthButton}
            onPress={() => router.push('/(auth)/inspector-login')}
            activeOpacity={0.85}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Already have inspector account? Sign in"
          >
            <Text style={styles.switchAuthText}>
              Already registered? <Text style={styles.switchAuthHighlight}>Sign In to Terminal</Text>
            </Text>
          </TouchableOpacity>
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
    padding: 20,
    paddingTop: 24,
    paddingBottom: 40,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginBottom: 16,
    paddingVertical: 6,
    minHeight: 44,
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
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 8,
    padding: 10,
    marginBottom: 14,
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
    color: '#14b8a6',
    fontWeight: '800',
  },
});
