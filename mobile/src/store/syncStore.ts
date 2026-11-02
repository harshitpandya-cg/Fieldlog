import { create } from 'zustand';
import {
  getPendingSyncReports,
  updateReportSyncStatus,
  getOfflineReports,
} from '../database/sqlite';
import { mobileReportsApi } from '../services/api';
import { showLocalNotification } from '../services/notifications';

interface SyncState {
  isOnline: boolean;
  isSyncing: boolean;
  pendingCount: number;
  lastSyncTime: string | null;
  syncMessage: string | null;
  setOnline: (status: boolean) => void;
  refreshPendingCount: () => Promise<void>;
  syncPendingReports: () => Promise<{ success: boolean; syncedCount: number }>;
}

export const useSyncStore = create<SyncState>((set, get) => ({
  isOnline: true,
  isSyncing: false,
  pendingCount: 0,
  lastSyncTime: null,
  syncMessage: null,

  setOnline: (status: boolean) => {
    const previous = get().isOnline;
    set({ isOnline: status });

    // Auto-trigger sync when connectivity returns
    if (!previous && status) {
      console.log('[SyncEngine] Connectivity restored. Automatically starting sync queue...');
      get().syncPendingReports();
    }
  },

  refreshPendingCount: async () => {
    try {
      const pending = await getPendingSyncReports();
      set({ pendingCount: pending.length });
    } catch (err) {
      console.warn('[SyncStore] Error counting pending reports:', err);
    }
  },

  syncPendingReports: async () => {
    if (get().isSyncing) return { success: false, syncedCount: 0 };

    const pending = await getPendingSyncReports();
    if (pending.length === 0) {
      set({ syncMessage: 'All reports are currently up to date.' });
      return { success: true, syncedCount: 0 };
    }

    set({ isSyncing: true, syncMessage: `Syncing ${pending.length} pending report(s)...` });
    let syncedSuccess = 0;

    for (const report of pending) {
      try {
        await updateReportSyncStatus(report.clientReportId, 'syncing');

        // Step 1: Upload photographic evidence if any
        const uploadedPhotoUrls: string[] = [];
        for (const obs of report.observations) {
          const obsUploadedPhotos: string[] = [];
          for (const localPhotoUri of obs.photos) {
            if (localPhotoUri.startsWith('http')) {
              obsUploadedPhotos.push(localPhotoUri);
            } else {
              try {
                const remoteUrl = await mobileReportsApi.uploadPhoto(localPhotoUri);
                obsUploadedPhotos.push(remoteUrl);
              } catch (photoErr) {
                console.warn('[SyncEngine] Could not upload photo, retaining local copy:', photoErr);
                obsUploadedPhotos.push(localPhotoUri);
              }
            }
          }
          obs.photos = obsUploadedPhotos;
          uploadedPhotoUrls.push(...obsUploadedPhotos);
        }

        // Step 2: Idempotent POST /reports/sync
        const payload = {
          clientReportId: report.clientReportId,
          taskId: report.taskId,
          observations: report.observations,
          checklist: report.checklist,
          location: report.location,
          photoUrls: uploadedPhotoUrls,
          inspectionDate: report.inspectionDate,
          synchronizationVersion: report.synchronizationVersion || 1,
        };

        const res = await mobileReportsApi.syncReport(payload);
        if (res.data?.success) {
          await updateReportSyncStatus(report.clientReportId, 'synced');
          syncedSuccess++;
          console.log(`[SyncEngine] Successfully synced report: ${report.clientReportId}`);
        }
      } catch (err: any) {
        console.error(`[SyncEngine] Failed to sync report ${report.clientReportId}:`, err.message);
        await updateReportSyncStatus(
          report.clientReportId,
          'sync_failed',
          err.response?.data?.message || err.message
        );
      }
    }

    const remaining = await getPendingSyncReports();
    set({
      isSyncing: false,
      pendingCount: remaining.length,
      lastSyncTime: new Date().toLocaleTimeString(),
      syncMessage:
        syncedSuccess > 0
          ? `Successfully synchronized ${syncedSuccess} inspection report(s)!`
          : 'Sync completed with pending items remaining.',
    });

    if (syncedSuccess > 0) {
      await showLocalNotification(
        'Inspection Reports Synced',
        `${syncedSuccess} inspection report(s) safely delivered to supervisor operations.`
      );
    }

    return { success: true, syncedCount: syncedSuccess };
  },
}));
