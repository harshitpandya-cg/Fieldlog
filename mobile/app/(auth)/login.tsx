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
import { Shield, Lock, Mail, Fingerprint, ArrowRight } from 'lucide-react-native';
import { useAuthStore } from '../../src/store/authStore';

export default function LoginScreen() {
  const router = useRouter();
  const { login, loginWithBiometrics, isAuthenticated, isLoading } = useAuthStore();

  const [email, setEmail] = useState('jordan.rivera@fieldlog.org');
  const [password, setPassword] = useState('FieldLog2026!');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated]);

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
      router.replace('/(tabs)');
    } else {
      setErrorMsg(res.message);
    }
  };

  const handleBiometricUnlock = async () => {
    const success = await loginWithBiometrics();
    if (success) {
      router.replace('/(tabs)');
    } else {
      Alert.alert(
        'Biometric Check',
        'Please sign in with your email and password first, or ensure biometric unlock is enabled in your device settings.'
      );
    }
  };

  const selectDemoInspector = (inspectorEmail: string) => {
    setEmail(inspectorEmail);
    setPassword('FieldLog2026!');
    setErrorMsg('');
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.keyboardContainer}
    >
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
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

          {errorMsg ? (
            <View style={styles.errorContainer}>
              <Text style={styles.errorText}>{errorMsg}</Text>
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
            style={styles.biometricButton}
            onPress={handleBiometricUnlock}
            activeOpacity={0.8}
          >
            <Fingerprint size={20} color="#14b8a6" />
            <Text style={styles.biometricButtonText}>Unlock with Biometrics (Face/Fingerprint)</Text>
          </TouchableOpacity>

          {/* Fast Test Selector Bar */}
          <View style={styles.demoSection}>
            <Text style={styles.demoTitle}>QUICK INSPECTOR SELECTOR</Text>
            <View style={styles.demoButtonsContainer}>
              <TouchableOpacity
                style={styles.demoButton}
                onPress={() => selectDemoInspector('jordan.rivera@fieldlog.org')}
              >
                <Text style={styles.demoButtonText}>Jordan Rivera (Roads)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.demoButton}
                onPress={() => selectDemoInspector('samira.patel@fieldlog.org')}
              >
                <Text style={styles.demoButtonText}>Samira Patel (Drainage)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.demoButton}
                onPress={() => selectDemoInspector('marcus.vance@fieldlog.org')}
              >
                <Text style={styles.demoButtonText}>Marcus Vance (Lighting)</Text>
              </TouchableOpacity>
            </View>
          </View>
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
    padding: 24,
  },
  brandContainer: {
    alignItems: 'center',
    marginBottom: 28,
  },
  logoBadge: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: '#0d9488',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#14b8a6',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 8,
  },
  brandTitle: {
    fontSize: 28,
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
    padding: 24,
    borderWidth: 1,
    borderColor: '#1e293b',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 10,
  },
  cardHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 16,
  },
  errorContainer: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
    borderRadius: 10,
    padding: 10,
    marginBottom: 16,
  },
  errorText: {
    color: '#fca5a5',
    fontSize: 12,
    fontWeight: '500',
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    color: '#94a3b8',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0b1329',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1e2d5c',
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    color: '#ffffff',
    fontSize: 14,
    paddingVertical: 12,
  },
  submitButton: {
    backgroundColor: '#0d9488',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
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
    borderWidth: 1,
    borderColor: '#1e2d5c',
    borderRadius: 12,
    paddingVertical: 12,
    marginTop: 12,
    backgroundColor: 'rgba(11, 19, 41, 0.6)',
  },
  biometricButtonText: {
    color: '#14b8a6',
    fontSize: 12,
    fontWeight: '600',
  },
  demoSection: {
    marginTop: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#1e2d5c',
  },
  demoTitle: {
    color: '#64748b',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  demoButtonsContainer: {
    gap: 6,
  },
  demoButton: {
    backgroundColor: '#0b1329',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#1e2d5c',
  },
  demoButtonText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '600',
  },
});
