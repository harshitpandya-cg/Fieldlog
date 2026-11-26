import { create } from 'zustand';
import {
  getPendingSyncReports,
  updateReportSyncStatus,
  getOfflineReports,
} from '../constants/sqlite';
import { mobileReportsApi } from '../constants/api';
import { showLocalNotification } from '../constants/notifications';

export const useSyncStore = create((set, get) => ({
  isOnline: true,
  isSyncing: false,
  pendingCount: 0,
  lastSyncTime: null,
  syncMessage: null,

  setOnline: (status) => {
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
        const uploadedPhotoUrls = [];
        for (const obs of report.observations) {
          const obsUploadedPhotos = [];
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
        } else {
          await updateReportSyncStatus(
            report.clientReportId,
            'sync_failed',
            res.data?.message || 'Sync rejected by server'
          );
        }
      } catch (err) {
        console.warn(`[SyncEngine] Report ${report.clientReportId} sync failure:`, err.message);
        await updateReportSyncStatus(
          report.clientReportId,
          'sync_failed',
          err.response?.data?.message || err.message || 'Network disconnected during upload'
        );
      }
    }

    const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    set({
      isSyncing: false,
      lastSyncTime: now,
      syncMessage:
        syncedSuccess > 0
          ? `Successfully synced ${syncedSuccess} inspection report(s).`
          : 'Sync completed with retries scheduled.',
    });

    await get().refreshPendingCount();

    if (syncedSuccess > 0) {
      await showLocalNotification(
        'Offline Synchronization Completed',
        `Successfully uploaded ${syncedSuccess} inspection report(s) to operations.`
      );
    }

    return { success: true, syncedCount: syncedSuccess };
  },
}));

export default useSyncStore;
