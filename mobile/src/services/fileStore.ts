import * as FileSystem from 'expo-file-system';

const EVIDENCE_DIR = `${FileSystem.documentDirectory}fieldlog_evidence/`;

/**
 * Native Feature 9: FileSystem Evidence Persistence
 * Ensures captured photos survive app restarts, crashes, and device reboots.
 */
export async function initEvidenceDirectory(): Promise<void> {
  try {
    const dirInfo = await FileSystem.getInfoAsync(EVIDENCE_DIR);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(EVIDENCE_DIR, { intermediates: true });
      console.log('[FileSystem] Evidence directory initialized:', EVIDENCE_DIR);
    }
  } catch (err) {
    console.warn('[FileSystem] Error initializing directory:', err);
  }
}

/**
 * Save captured photo to persistent evidence directory
 */
export async function savePersistentPhoto(tempUri: string): Promise<string> {
  await initEvidenceDirectory();
  try {
    const filename = `photo_${Date.now()}_${Math.random().toString(36).substring(7)}.jpg`;
    const destination = `${EVIDENCE_DIR}${filename}`;

    await FileSystem.copyAsync({
      from: tempUri,
      to: destination,
    });

    console.log('[FileSystem] Photo safely persisted to:', destination);
    return destination;
  } catch (err) {
    console.error('[FileSystem] Failed to persist photo:', err);
    return tempUri; // Fallback to temp URI if copy fails
  }
}

/**
 * Export summary text document for sharing
 */
export async function exportReportSummaryDocument(
  clientReportId: string,
  summaryText: string
): Promise<string> {
  await initEvidenceDirectory();
  const filePath = `${EVIDENCE_DIR}inspection_${clientReportId.slice(0, 8)}.txt`;
  await FileSystem.writeAsStringAsync(filePath, summaryText, {
    encoding: FileSystem.EncodingType.UTF8,
  });
  return filePath;
}
