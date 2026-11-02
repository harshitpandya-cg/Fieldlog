import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  User as UserIcon,
  Phone,
  Mail,
  Shield,
  Fingerprint,
  Users,
  Database,
  LogOut,
  ChevronRight,
  HardDrive,
  Info,
} from 'lucide-react-native';
import { useAuthStore } from '../../src/store/authStore';
import { useNativeFeatures } from '../../src/hooks/useNativeFeatures';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, biometricsEnabled, toggleBiometrics, logout } = useAuthStore();
  const { pickTeamContact } = useNativeFeatures();

  const [selectedContact, setSelectedContact] = useState<{ name: string; phone: string } | null>(
    null
  );

  const handlePickContact = async () => {
    const contact = await pickTeamContact();
    if (contact) {
      setSelectedContact(contact);
    }
  };

  const handleCallContact = () => {
    if (selectedContact?.phone) {
      Linking.openURL(`tel:${selectedContact.phone}`);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Sign Out of Terminal',
      'Are you sure you want to sign out? Your offline reports stored in SQLite will remain safely persisted on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/(auth)/login');
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>
      {/* Profile Header */}
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{user?.name?.charAt(0) || 'I'}</Text>
        </View>
        <Text style={styles.userName}>{user?.name || 'Field Inspector'}</Text>
        <Text style={styles.userRole}>REGISTERED FIELD INSPECTOR</Text>
        <Text style={styles.userDept}>{user?.department || 'Infrastructure Operations'}</Text>

        <View style={styles.infoRow}>
          <Mail size={14} color="#64748b" />
          <Text style={styles.infoText}>{user?.email}</Text>
        </View>
        {user?.phone ? (
          <View style={styles.infoRow}>
            <Phone size={14} color="#64748b" />
            <Text style={styles.infoText}>{user?.phone}</Text>
          </View>
        ) : null}
      </View>

      {/* Native Feature 7: Biometrics Section */}
      <View style={styles.section}>
        <Text style={styles.sectionHeader}>SECURITY & BIOMETRICS (NATIVE)</Text>
        <View style={styles.settingCard}>
          <View style={styles.settingRow}>
            <View style={styles.settingIconWrapper}>
              <Fingerprint size={20} color="#0d9488" />
            </View>
            <View style={styles.settingTextWrapper}>
              <Text style={styles.settingTitle}>Biometric Screen Unlock</Text>
              <Text style={styles.settingSubtitle}>
                Use Fingerprint or Face ID to quickly unlock FieldLog
              </Text>
            </View>
            <Switch
              value={biometricsEnabled}
              onValueChange={toggleBiometrics}
              trackColor={{ false: '#cbd5e1', true: '#0d9488' }}
              thumbColor="#ffffff"
            />
          </View>
        </View>
      </View>

      {/* Native Feature 3: Contacts Integration */}
      <View style={styles.section}>
        <Text style={styles.sectionHeader}>FIELD TEAM COORDINATION (NATIVE)</Text>
        <View style={styles.settingCard}>
          <Text style={styles.cardDesc}>
            Select a colleague or supervisor contact on-site for immediate technical or safety coordination.
          </Text>

          {selectedContact ? (
            <View style={styles.contactCard}>
              <View>
                <Text style={styles.contactName}>{selectedContact.name}</Text>
                <Text style={styles.contactPhone}>{selectedContact.phone || 'No phone number'}</Text>
              </View>
              {selectedContact.phone ? (
                <TouchableOpacity style={styles.callButton} onPress={handleCallContact}>
                  <Phone size={14} color="#ffffff" />
                  <Text style={styles.callButtonText}>Call</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}

          <TouchableOpacity style={styles.pickContactButton} onPress={handlePickContact}>
            <Users size={16} color="#0d9488" />
            <Text style={styles.pickContactText}>
              {selectedContact ? 'Choose Different Contact' : 'Select Team Contact from Phone'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Offline Storage Metrics */}
      <View style={styles.section}>
        <Text style={styles.sectionHeader}>LOCAL DATA PERSISTENCE</Text>
        <View style={styles.settingCard}>
          <View style={styles.storageRow}>
            <HardDrive size={18} color="#64748b" />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.storageTitle}>expo-sqlite Database</Text>
              <Text style={styles.storageSubtitle}>Active schema with atomic rollback safeguards</Text>
            </View>
            <Text style={styles.storageStatus}>Encrypted</Text>
          </View>

          <View style={[styles.storageRow, { marginTop: 12 }]}>
            <Database size={18} color="#64748b" />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.storageTitle}>expo-file-system Photos</Text>
              <Text style={styles.storageSubtitle}>Persistent sandbox evidence cache directory</Text>
            </View>
            <Text style={styles.storageStatus}>Active</Text>
          </View>
        </View>
      </View>

      {/* Sign Out Button */}
      <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.85}>
        <LogOut size={16} color="#ef4444" />
        <Text style={styles.logoutText}>Sign Out of FieldLog</Text>
      </TouchableOpacity>

      <Text style={styles.versionNotice}>FieldLog Mobile v1.0.0 • Offline-First Inspection Suite</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  profileCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 20,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#0d9488',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  avatarText: {
    fontSize: 26,
    fontWeight: '800',
    color: '#ffffff',
  },
  userName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0f172a',
  },
  userRole: {
    fontSize: 10,
    fontWeight: '700',
    color: '#0d9488',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  userDept: {
    fontSize: 12,
    color: '#64748b',
    marginTop: 2,
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  infoText: {
    fontSize: 12,
    color: '#475569',
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748b',
    letterSpacing: 0.5,
    marginBottom: 8,
    paddingLeft: 4,
  },
  settingCard: {
    backgroundColor: '#ffffff',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#e2e8f0',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingIconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#f0fdfa',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  settingTextWrapper: {
    flex: 1,
    marginRight: 8,
  },
  settingTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  settingSubtitle: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 1,
  },
  cardDesc: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 12,
    lineHeight: 16,
  },
  contactCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 12,
  },
  contactName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  contactPhone: {
    fontSize: 11,
    color: '#64748b',
    marginTop: 2,
  },
  callButton: {
    backgroundColor: '#0d9488',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  callButtonText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
  },
  pickContactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#ccfbf1',
    backgroundColor: '#f0fdfa',
    borderRadius: 10,
    paddingVertical: 10,
  },
  pickContactText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f766e',
  },
  storageRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  storageTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0f172a',
  },
  storageSubtitle: {
    fontSize: 10,
    color: '#64748b',
    marginTop: 1,
  },
  storageStatus: {
    fontSize: 10,
    fontWeight: '700',
    color: '#10b981',
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fee2e2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 8,
  },
  logoutText: {
    color: '#dc2626',
    fontSize: 13,
    fontWeight: '700',
  },
  versionNotice: {
    textAlign: 'center',
    fontSize: 10,
    color: '#94a3b8',
    marginTop: 16,
  },
});
