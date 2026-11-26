import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  Shield,
  Activity,
  ClipboardList,
  ArrowRight,
  UserPlus,
  LogIn,
  CheckCircle2,
  HardDrive,
  Camera,
  MapPin,
  Server,
} from 'lucide-react-native';
import ServerConfigModal from '../../components/ServerConfigModal';

export default function AuthPortalGateway() {
  const router = useRouter();
  const [serverModalVisible, setServerModalVisible] = useState(false);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Server Connection Bar */}
      <View style={styles.topBarRow}>
        <TouchableOpacity
          style={styles.serverSettingsBtn}
          onPress={() => setServerModalVisible(true)}
          activeOpacity={0.8}
          accessible={true}
          accessibilityRole="button"
          accessibilityLabel="Server connection settings"
        >
          <Server size={14} color="#38bdf8" />
          <Text style={styles.serverSettingsBtnText}>Server IP Settings</Text>
        </TouchableOpacity>
      </View>

      {/* Brand Header */}
      <View style={styles.brandContainer}>
        <View style={styles.logoBadge} accessible={false}>
          <Shield size={38} color="#ffffff" />
        </View>
        <Text style={styles.brandTitle} accessibilityRole="header">
          Field<Text style={styles.brandAccent}>Log</Text>
        </Text>
        <Text style={styles.brandTagline}>Smart Civil Infrastructure Inspection Platform</Text>
        <Text style={styles.gatewaySubtitle}>
          Select your operational terminal to sign in or create an account
        </Text>
      </View>

      {/* PORTAL OPTION 1: FIELD INSPECTOR */}
      <View
        style={[styles.portalCard, styles.inspectorCardBorder]}
        accessible={true}
        accessibilityRole="summary"
        accessibilityLabel="Field Inspector Portal: On-site mobile checklist, offline SQLite caching, camera and GPS geotagging"
      >
        <View style={styles.portalHeaderRow}>
          <View style={[styles.portalIconWrapper, { backgroundColor: 'rgba(20, 184, 166, 0.15)' }]}>
            <ClipboardList size={24} color="#14b8a6" />
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <View style={styles.badgeInspector}>
              <Text style={styles.badgeInspectorText}>ON-SITE FIELD OPERATIONS</Text>
            </View>
            <Text style={styles.portalTitle}>Field Inspector Terminal</Text>
          </View>
        </View>

        <Text style={styles.portalDesc}>
          Engineered for field engineers and inspectors on the road. Execute structured safety checklists, capture geotagged photos, and work offline with atomic SQLite sync.
        </Text>

        <View style={styles.featuresList}>
          <View style={styles.featureItem}>
            <HardDrive size={13} color="#2dd4bf" />
            <Text style={styles.featureText}>100% Offline SQLite Storage</Text>
          </View>
          <View style={styles.featureItem}>
            <Camera size={13} color="#2dd4bf" />
            <Text style={styles.featureText}>Camera Evidence Vault</Text>
          </View>
          <View style={styles.featureItem}>
            <MapPin size={13} color="#2dd4bf" />
            <Text style={styles.featureText}>GPS Site Geotagging</Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.portalActionRow}>
          <TouchableOpacity
            style={styles.inspectorLoginBtn}
            onPress={() => router.push('/(auth)/inspector-login')}
            activeOpacity={0.85}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Sign in to Field Inspector Terminal"
            accessibilityHint="Opens dedicated login screen for field inspectors"
          >
            <LogIn size={16} color="#ffffff" style={{ marginRight: 6 }} />
            <Text style={styles.inspectorLoginBtnText}>Inspector Sign In</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.inspectorRegisterBtn}
            onPress={() => router.push('/(auth)/inspector-register')}
            activeOpacity={0.85}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Register new Field Inspector account"
            accessibilityHint="Opens dedicated registration screen for field inspectors"
          >
            <UserPlus size={16} color="#2dd4bf" style={{ marginRight: 6 }} />
            <Text style={styles.inspectorRegisterBtnText}>New Inspector</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* PORTAL OPTION 2: COMMAND SUPERVISOR */}
      <View
        style={[styles.portalCard, styles.supervisorCardBorder]}
        accessible={true}
        accessibilityRole="summary"
        accessibilityLabel="Command Supervisor Center: Citywide monitoring, task dispatching, defect evidence verification and approvals"
      >
        <View style={styles.portalHeaderRow}>
          <View style={[styles.portalIconWrapper, { backgroundColor: 'rgba(2, 132, 199, 0.15)' }]}>
            <Activity size={24} color="#38bdf8" />
          </View>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <View style={styles.badgeSupervisor}>
              <Text style={styles.badgeSupervisorText}>OPERATIONS & DISPATCH</Text>
            </View>
            <Text style={styles.portalTitle}>Command Supervisor Center</Text>
          </View>
        </View>

        <Text style={styles.portalDesc}>
          Engineered for operations managers and chief supervisors. Dispatch citywide inspection tasks, monitor personnel on shift, inspect high-res photos, and certify reports.
        </Text>

        <View style={styles.featuresList}>
          <View style={styles.featureItem}>
            <CheckCircle2 size={13} color="#38bdf8" />
            <Text style={styles.featureText}>Citywide Task Dispatch</Text>
          </View>
          <View style={styles.featureItem}>
            <Camera size={13} color="#38bdf8" />
            <Text style={styles.featureText}>Photo Evidence Verification</Text>
          </View>
          <View style={styles.featureItem}>
            <Shield size={13} color="#38bdf8" />
            <Text style={styles.featureText}>Report Review & Approvals</Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.portalActionRow}>
          <TouchableOpacity
            style={styles.supervisorLoginBtn}
            onPress={() => router.push('/(auth)/supervisor-login')}
            activeOpacity={0.85}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Sign in to Command Supervisor Center"
            accessibilityHint="Opens dedicated login screen for operations supervisors"
          >
            <LogIn size={16} color="#ffffff" style={{ marginRight: 6 }} />
            <Text style={styles.supervisorLoginBtnText}>Supervisor Sign In</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.supervisorRegisterBtn}
            onPress={() => router.push('/(auth)/supervisor-register')}
            activeOpacity={0.85}
            accessible={true}
            accessibilityRole="button"
            accessibilityLabel="Register new Command Supervisor account"
            accessibilityHint="Opens dedicated registration screen for operations supervisors"
          >
            <UserPlus size={16} color="#38bdf8" style={{ marginRight: 6 }} />
            <Text style={styles.supervisorRegisterBtnText}>New Supervisor</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.footerNotice}>
        FieldLog Enterprise v58.0.5 • Strict Role-Based Access Isolation
      </Text>

      <ServerConfigModal
        visible={serverModalVisible}
        onClose={() => setServerModalVisible(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0b1329',
  },
  scrollContent: {
    padding: 20,
    paddingTop: 36,
    paddingBottom: 40,
  },
  topBarRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 12,
  },
  serverSettingsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(2, 132, 199, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.35)',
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
  brandContainer: {
    alignItems: 'center',
    marginBottom: 24,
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
    fontWeight: '500',
  },
  gatewaySubtitle: {
    fontSize: 13,
    color: '#cbd5e1',
    marginTop: 10,
    textAlign: 'center',
    paddingHorizontal: 16,
    lineHeight: 18,
  },
  portalCard: {
    backgroundColor: '#111d3d',
    borderRadius: 18,
    padding: 18,
    marginBottom: 18,
    borderWidth: 1.5,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  inspectorCardBorder: {
    borderColor: 'rgba(20, 184, 166, 0.4)',
  },
  supervisorCardBorder: {
    borderColor: 'rgba(2, 132, 199, 0.4)',
  },
  portalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  portalIconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeInspector: {
    backgroundColor: 'rgba(20, 184, 166, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginBottom: 3,
  },
  badgeInspectorText: {
    color: '#2dd4bf',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  badgeSupervisor: {
    backgroundColor: 'rgba(2, 132, 199, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'flex-start',
    marginBottom: 3,
  },
  badgeSupervisorText: {
    color: '#38bdf8',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  portalTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    flexShrink: 1,
    lineHeight: 23,
  },
  portalDesc: {
    color: '#cbd5e1',
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 12,
  },
  featuresList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#0b1329',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  featureText: {
    color: '#e2e8f0',
    fontSize: 10,
    fontWeight: '600',
  },
  portalActionRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  inspectorLoginBtn: {
    flex: 1,
    minWidth: 130,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0d9488',
    borderRadius: 10,
    minHeight: 48,
    paddingHorizontal: 10,
  },
  inspectorLoginBtnText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  inspectorRegisterBtn: {
    flex: 1,
    minWidth: 120,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(20, 184, 166, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(20, 184, 166, 0.4)',
    borderRadius: 10,
    minHeight: 48,
    paddingHorizontal: 8,
  },
  inspectorRegisterBtnText: {
    color: '#2dd4bf',
    fontSize: 12.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  supervisorLoginBtn: {
    flex: 1,
    minWidth: 130,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0284c7',
    borderRadius: 10,
    minHeight: 48,
    paddingHorizontal: 10,
  },
  supervisorLoginBtnText: {
    color: '#ffffff',
    fontSize: 12.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  supervisorRegisterBtn: {
    flex: 1,
    minWidth: 120,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(2, 132, 199, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(2, 132, 199, 0.4)',
    borderRadius: 10,
    minHeight: 48,
    paddingHorizontal: 8,
  },
  supervisorRegisterBtnText: {
    color: '#38bdf8',
    fontSize: 12.5,
    fontWeight: '700',
    textAlign: 'center',
  },
  footerNotice: {
    textAlign: 'center',
    color: '#64748b',
    fontSize: 11,
    marginTop: 10,
  },
});
