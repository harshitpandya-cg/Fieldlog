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
  ShieldCheck,
  Fingerprint,
  Users,
  Database,
  LogOut,
  HardDrive,
  Info,
  Lock,
  ArrowRightLeft,
} from 'lucide-react-native';
import { useAuthStore } from '../../hooks/useAuth';
import { useNativeFeatures } from '../../hooks/useNativeFeatures';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, biometricsEnabled, toggleBiometrics, logout } = useAuthStore();
  const { pickTeamContact } = useNativeFeatures();

  const [selectedContact, setSelectedContact] = useState(null);

  const isSupervisor = user?.role === 'supervisor';

  const handleToggleBiometrics = async () => {
    const res = await toggleBiometrics();
    if (res?.message) {
      Alert.alert('Biometrics Updated', res.message);
    }
  };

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
            router.replace('/(auth)');
          },
        },
      ]
    );
  };

  const handleSwitchAccountPrompt = () => {
    Alert.alert(
      'Role-Based Access Control',
      `Your current account (${user?.email || 'this user'}) is officially assigned as: ${
        isSupervisor ? 'Command Supervisor' : 'Field Inspector'
      }.\n\nUnder FieldLog security policy, a single identity cannot access both roles interchangeably. To access ${
        isSupervisor ? 'Field Inspector' : 'Supervisor'
      } capabilities, please sign out and sign in with authorized credentials.`,
      [
        { text: 'Keep Current Account', style: 'cancel' },
        {
          text: 'Sign In as Different User',
          onPress: async () => {
            await logout();
            router.replace('/(auth)');
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      accessible={false}
      showsVerticalScrollIndicator={false}
    >
      {/* Profile Header Card */}
      <View
        style={styles.profileCard}
        accessible={true}
        accessibilityRole="summary"
        accessibilityLabel={`User Profile for ${user?.name || 'Personnel'}, Role: ${
          isSupervisor ? 'Command Supervisor' : 'Field Inspector'
        }, Department: ${user?.department || 'Infrastructure Operations'}`}
      >
        <View
          style={styles.avatar}
          accessible={true}
          accessibilityRole="image"
          accessibilityLabel={`Profile avatar for ${user?.name || 'Inspector'}`}
        >
          <Text style={styles.avatarText}>{user?.name?.charAt(0) || (isSupervisor ? 'S' : 'I')}</Text>
        </View>

        <Text style={styles.userName} accessibilityRole="header">
          {user?.name || (isSupervisor ? 'Supervisor Officer' : 'Field Inspector')}
        </Text>

        <View style={[styles.roleBadge, isSupervisor ? styles.roleBadgeSupervisor : styles.roleBadgeInspector]}>
          <ShieldCheck size={13} color={isSupervisor ? '#0284c7' : '#0d9488'} />
          <Text style={[styles.roleBadgeText, isSupervisor ? styles.roleBadgeTextSupervisor : styles.roleBadgeTextInspector]}>
            {isSupervisor ? 'OFFICIAL COMMAND SUPERVISOR' : 'VERIFIED FIELD INSPECTOR'}
          </Text>
        </View>

        <Text style={styles.userDept}>{user?.department || 'Infrastructure Operations Division'}</Text>

        <View style={styles.infoRow} accessible={true} accessibilityLabel={`Email: ${user?.email || 'Not available'}`}>
          <Mail size={14} color="#475569" />
          <Text style={styles.infoText}>{user?.email || 'N/A'}</Text>
        </View>

        {user?.phone ? (
          <View style={styles.infoRow} accessible={true} accessibilityLabel={`Phone: ${user.phone}`}>
            <Phone size={14} color="#475569" />
            <Text style={styles.infoText}>{user.phone}</Text>
          </View>
        ) : null}
      </View>

      {/* Operational Dashboard Role (Strict RBAC Protection) */}
      <View style={styles.section}>
        <Text style={styles.sectionHeader} accessibilityRole="header">
          OPERATIONAL ROLE & PERMISSIONS (RBAC)
        </Text>
        <View style={styles.settingCard}>
          <View style={styles.roleHeaderRow}>
            <View
              style={[
                styles.settingIconWrapper,
                { backgroundColor: isSupervisor ? '#e0f2fe' : '#ccfbf1' },
              ]}
              accessible={false}
            >
              {isSupervisor ? (
                <Shield size={20} color="#0284c7" />
              ) : (
                <UserIcon size={20} color="#0d9488" />
              )}
            </View>
            <View style={{ flex: 1, marginLeft: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={styles.settingTitle}>
                  {isSupervisor ? 'Command Supervisor' : 'Field Inspector'}
                </Text>
                <View style={styles.lockedPill}>
                  <Lock size={10} color="#047857" />
                  <Text style={styles.lockedPillText}>Strict RBAC</Text>
                </View>
              </View>
              <Text style={styles.settingSubtitle}>
                {isSupervisor
                  ? 'Citywide Command Monitor, Task Dispatching, Inspector Oversight & Report Approvals.'
                  : 'On-Site Checklist Inspections, Geotagged Photographic Evidence & Offline Storage.'}
              </Text>
            </View>
          </View>

          {/* Policy Explanation Banner */}
          <View
            style={styles.rbacNoticeBox}
            accessible={true}
            accessibilityRole="text"
            accessibilityLabel="Role-Based Access Control Notice: Roles are permanently bound to organizational identity. A single account cannot assume both supervisor and inspector identities."
          >
            <Info size={16} color="#0369a1" style={{ marginTop: 2, marginRight: 8 }} />
            <Text style={styles.rbacNoticeText}>
              <Text style={{ fontWeight: '700' }}>Strict Role Security Enforced: </Text>
              To prevent authorization conflicts and ensure non-repudiation of inspections, your role is permanently bound to your credentials ({user?.email}). Users cannot switch or elevate roles with the same account.
            </Text>
          </View>

          {/* Switch Account Button */}
          <TouchableOpacity
            style={styles.switchAccountButton}
            onPress={handleSwitchAccountPrompt}
            activeOpacity={0.85}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Sign in with different operational role"
            accessibilityHint="Allows signing in with another account authorized for different duties"
          >
            <ArrowRightLeft size={16} color="#0284c7" />
            <Text style={styles.switchAccountButtonText}>
              Need Different Privileges? Switch Account
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Security & Biometrics */}
      <View style={styles.section}>
        <Text style={styles.sectionHeader} accessibilityRole="header">
          SECURITY & BIOMETRICS (HARDWARE)
        </Text>
        <View style={styles.settingCard}>
          <View style={styles.settingRow}>
            <View style={styles.settingIconWrapper} accessible={false}>
              <Fingerprint size={20} color="#0d9488" />
            </View>
            <View style={styles.settingTextWrapper}>
              <Text style={styles.settingTitle}>Biometric Screen Unlock</Text>
              <Text style={styles.settingSubtitle}>
                Unlock field inspection drafts with device Fingerprint or Face ID
              </Text>
            </View>
            <Switch
              value={biometricsEnabled}
              onValueChange={handleToggleBiometrics}
              trackColor={{ false: '#cbd5e1', true: '#0d9488' }}
              thumbColor="#ffffff"
              accessible={true}
              accessibilityRole="switch"
              accessibilityLabel="Biometric Screen Unlock"
              accessibilityHint="Double tap to toggle fingerprint or Face ID authentication for this app"
              accessibilityState={{ checked: biometricsEnabled }}
            />
          </View>
        </View>
      </View>

      {/* Team Coordination */}
      <View style={styles.section}>
        <Text style={styles.sectionHeader} accessibilityRole="header">
          FIELD TEAM COORDINATION (DEVICE CONTACTS)
        </Text>
        <View style={styles.settingCard}>
          <Text style={styles.cardDesc}>
            Select a colleague or supervisor contact from your mobile address book for rapid on-site safety and technical escalation.
          </Text>

          {selectedContact ? (
            <View
              style={styles.contactCard}
              accessible={true}
              accessibilityRole="summary"
              accessibilityLabel={`Selected team contact: ${selectedContact.name}, phone: ${selectedContact.phone || 'No phone'}`}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.contactName}>{selectedContact.name}</Text>
                <Text style={styles.contactPhone}>{selectedContact.phone || 'No phone number available'}</Text>
              </View>
              {selectedContact.phone ? (
                <TouchableOpacity
                  style={styles.callButton}
                  onPress={handleCallContact}
                  accessible={true}
                  accessibilityRole="button"
                  accessibilityLabel={`Call ${selectedContact.name} at ${selectedContact.phone}`}
                  accessibilityHint="Opens device phone dialer"
                >
                  <Phone size={14} color="#ffffff" />
                  <Text style={styles.callButtonText}>Call</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}

          <TouchableOpacity
            style={styles.pickContactButton}
            onPress={handlePickContact}
            activeOpacity={0.8}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel={selectedContact ? 'Choose a different team contact' : 'Select team contact from phone directory'}
            accessibilityHint="Opens system contact picker to select a team member"
          >
            <Users size={16} color="#0f766e" />
            <Text style={styles.pickContactText}>
              {selectedContact ? 'Choose Different Contact' : 'Select Team Contact from Phone'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Local Storage Metrics */}
      <View style={styles.section}>
        <Text style={styles.sectionHeader} accessibilityRole="header">
          LOCAL DATA PERSISTENCE & PRIVACY
        </Text>
        <View style={styles.settingCard}>
          <View
            style={styles.storageRow}
            accessible={true}
            accessibilityLabel="SQLite Database Storage: Active encrypted schema with atomic rollback safeguards"
          >
            <HardDrive size={18} color="#475569" />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.storageTitle}>expo-sqlite Structured Database</Text>
              <Text style={styles.storageSubtitle}>Active schema with atomic transaction safeguards</Text>
            </View>
            <Text style={styles.storageStatus}>Encrypted</Text>
          </View>

          <View
            style={[styles.storageRow, { marginTop: 12 }]}
            accessible={true}
            accessibilityLabel="FileSystem Photo Evidence: Persistent sandbox storage directory active"
          >
            <Database size={18} color="#475569" />
            <View style={{ flex: 1, marginLeft: 10 }}>
              <Text style={styles.storageTitle}>expo-file-system Evidence Vault</Text>
              <Text style={styles.storageSubtitle}>Persistent sandbox evidence cache directory</Text>
            </View>
            <Text style={styles.storageStatus}>Active</Text>
          </View>
        </View>
      </View>

      {/* Sign Out Button */}
      <TouchableOpacity
        style={styles.logoutButton}
        onPress={handleLogout}
        activeOpacity={0.85}
        accessible={true}
        accessibilityRole="button"
        accessibilityLabel="Sign out of FieldLog terminal"
        accessibilityHint="Safely logs out of your session. Offline drafts remain saved on this device."
      >
        <LogOut size={18} color="#dc2626" />
        <Text style={styles.logoutText}>Sign Out of FieldLog</Text>
      </TouchableOpacity>

      <Text style={styles.versionNotice}>
        FieldLog Mobile v58.0.5 • Strict RBAC & Offline-First Inspection Suite
      </Text>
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
    paddingBottom: 95,
  },
  profileCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#0d9488',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  avatarText: {
    fontSize: 28,
    fontWeight: '800',
    color: '#ffffff',
  },
  userName: {
    fontSize: 19,
    fontWeight: '800',
    color: '#0f172a',
    textAlign: 'center',
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    marginTop: 6,
    marginBottom: 4,
  },
  roleBadgeSupervisor: {
    backgroundColor: '#e0f2fe',
    borderWidth: 1,
    borderColor: '#bae6fd',
  },
  roleBadgeInspector: {
    backgroundColor: '#ccfbf1',
    borderWidth: 1,
    borderColor: '#99f6e4',
  },
  roleBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  roleBadgeTextSupervisor: {
    color: '#0369a1',
  },
  roleBadgeTextInspector: {
    color: '#0f766e',
  },
  userDept: {
    fontSize: 12,
    color: '#475569',
    marginTop: 2,
    marginBottom: 12,
    fontWeight: '500',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
  },
  infoText: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '500',
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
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
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingIconWrapper: {
    width: 38,
    height: 38,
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
    fontSize: 14,
    fontWeight: '700',
    color: '#0f172a',
  },
  settingSubtitle: {
    fontSize: 12,
    color: '#475569',
    marginTop: 2,
    lineHeight: 16,
  },
  cardDesc: {
    fontSize: 12,
    color: '#334155',
    marginBottom: 12,
    lineHeight: 17,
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
    color: '#475569',
    marginTop: 2,
  },
  callButton: {
    backgroundColor: '#0d9488',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    minHeight: 44,
  },
  callButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  pickContactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#99f6e4',
    backgroundColor: '#f0fdfa',
    borderRadius: 10,
    paddingVertical: 12,
    minHeight: 48,
  },
  pickContactText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f766e',
  },
  storageRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  storageTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0f172a',
  },
  storageSubtitle: {
    fontSize: 11,
    color: '#475569',
    marginTop: 1,
  },
  storageStatus: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065f46',
    backgroundColor: '#d1fae5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  roleHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  lockedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#d1fae5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  lockedPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#065f46',
  },
  rbacNoticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#f0f9ff',
    borderWidth: 1,
    borderColor: '#bae6fd',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  rbacNoticeText: {
    flex: 1,
    fontSize: 11,
    color: '#0369a1',
    lineHeight: 16,
  },
  switchAccountButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 10,
    paddingVertical: 12,
    minHeight: 48,
  },
  switchAccountButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0284c7',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fee2e2',
    borderWidth: 1,
    borderColor: '#fca5a5',
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 8,
    minHeight: 50,
  },
  logoutText: {
    color: '#b91c1c',
    fontSize: 14,
    fontWeight: '700',
  },
  versionNotice: {
    textAlign: 'center',
    fontSize: 11,
    color: '#64748b',
    marginTop: 18,
    fontWeight: '500',
  },
});
