import { useState } from 'react';
import * as Location from 'expo-location';
import * as Contacts from 'expo-contacts';
import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import { Alert } from 'react-native';
import { exportReportSummaryDocument } from '../constants/fileStore';

/**
 * Consolidated Native Device Capabilities
 */
export function useNativeFeatures() {
  const [locationLoading, setLocationLoading] = useState(false);

  /**
   * Native Feature 2: Location (GPS)
   */
  const getCurrentLocation = async () => {
    setLocationLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Location Permission Needed',
          'Location access is needed to attach the inspection site to this report. You can enable it in Settings.'
        );
        setLocationLoading(false);
        return null;
      }

      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      let address = 'Verified Field Coordinates';
      try {
        const reverse = await Location.reverseGeocodeAsync({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });
        if (reverse && reverse.length > 0) {
          const r = reverse[0];
          address = `${r.name || ''} ${r.street || ''}, ${r.city || ''}`.trim() || address;
        }
      } catch (revErr) {
        // Address reverse geocode failed (e.g. offline) - continue with coordinates
      }

      setLocationLoading(false);
      return {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
        accuracy: loc.coords.accuracy || 0,
        address,
      };
    } catch (err) {
      console.warn('[Location] GPS fetch failed:', err);
      setLocationLoading(false);
      return null;
    }
  };

  /**
   * Native Feature 3: Team Contacts Coordination
   */
  const pickTeamContact = async () => {
    try {
      const { status } = await Contacts.requestPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Contacts Permission',
          'Contacts permission is needed to choose a supervisor or colleague for on-site coordination.'
        );
        return null;
      }

      const contact = await Contacts.presentContactPickerAsync();
      if (contact) {
        const name = contact.name || `${contact.firstName || ''} ${contact.lastName || ''}`.trim();
        const phone = contact.phoneNumbers?.[0]?.number || '';
        return { name: name || 'Team Member', phone };
      }
      return null;
    } catch (err) {
      console.warn('[Contacts] Error picking contact:', err);
      return null;
    }
  };

  /**
   * Native Feature 4: Clipboard Copy
   */
  const copyToClipboard = async (text, label = 'Content') => {
    try {
      await Clipboard.setStringAsync(text);
      Alert.alert('Copied to Clipboard', `${label} copied to device clipboard.`);
    } catch (err) {
      console.warn('[Clipboard] Error copying to clipboard:', err);
    }
  };

  /**
   * Native Feature 5: Document Sharing
   */
  const shareInspectionReport = async (report) => {
    try {
      const isAvailable = await Sharing.isAvailableAsync();
      if (!isAvailable) {
        Alert.alert('Sharing Unavailable', 'Native file sharing is not supported on this device.');
        return;
      }

      const summaryText = `
========================================
FIELDLOG INFRASTRUCTURE INSPECTION REPORT
========================================
Report ID: ${report.clientReportId}
Task: ${report.taskTitle}
Inspection Date: ${new Date(report.inspectionDate).toLocaleString()}
Status: ${report.reviewStatus.toUpperCase()}
Coordinates: ${report.location?.latitude?.toFixed(5) || 'N/A'}, ${report.location?.longitude?.toFixed(5) || 'N/A'}
Site Address: ${report.location?.address || 'Field Location'}

OBSERVATIONS RECORDED (${report.observations?.length || 0}):
${(report.observations || [])
  .map(
    (obs, idx) => `
[${idx + 1}] Severity: ${obs.severity?.toUpperCase()}
Title: ${obs.title}
Notes: ${obs.description}
Photos Attached: ${obs.photos?.length || 0}
`
  )
  .join('')}

CHECKLIST VERIFICATIONS:
${(report.checklist || [])
  .map(
    (item) => `[${item.status === 'completed' ? 'X' : ' '}] ${item.text} - ${item.status?.toUpperCase()}`
  )
  .join('\n')}

Generated securely from FieldLog Inspector Terminal.
========================================
      `.trim();

      const filePath = await exportReportSummaryDocument(report.clientReportId, summaryText);
      await Sharing.shareAsync(filePath, {
        mimeType: 'text/plain',
        dialogTitle: `Share FieldLog Report: ${report.taskTitle}`,
        UTI: 'public.plain-text',
      });
    } catch (err) {
      console.warn('[Sharing] Error sharing report:', err);
      Alert.alert('Share Failed', 'Could not open native share sheet.');
    }
  };

  return {
    locationLoading,
    getCurrentLocation,
    pickTeamContact,
    copyToClipboard,
    shareInspectionReport,
  };
}

export default useNativeFeatures;
