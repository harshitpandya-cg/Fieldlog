import * as SQLite from 'expo-sqlite';
import { Task, LocalReport, SyncStatus, ReviewStatus } from '../types';

let db: SQLite.SQLiteDatabase | null = null;

/**
 * Native Feature 9 (Part 2) & Section 7: SQLite Structured Offline Storage
 * High-performance local SQL database ensuring tasks and reports are accessible offline.
 */
export async function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!db) {
    db = await SQLite.openDatabaseAsync('fieldlog_offline.db');
    await initSchema(db);
  }
  return db;
}

async function initSchema(database: SQLite.SQLiteDatabase): Promise<void> {
  // 1. Tasks Cache Table
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      category TEXT NOT NULL,
      priority TEXT NOT NULL,
      address TEXT NOT NULL,
      site_name TEXT,
      longitude REAL,
      latitude REAL,
      deadline TEXT NOT NULL,
      special_instructions TEXT,
      status TEXT NOT NULL,
      checklist_template TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  // 2. Offline Reports & Sync Queue Table
  await database.execAsync(`
    CREATE TABLE IF NOT EXISTS reports (
      client_report_id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      task_title TEXT NOT NULL,
      inspector_id TEXT NOT NULL,
      observations_json TEXT NOT NULL,
      checklist_json TEXT NOT NULL,
      location_json TEXT NOT NULL,
      photo_urls_json TEXT NOT NULL,
      inspection_date TEXT NOT NULL,
      sync_version INTEGER DEFAULT 1,
      sync_status TEXT NOT NULL,
      review_status TEXT NOT NULL,
      supervisor_feedback TEXT,
      error_message TEXT,
      updated_at TEXT NOT NULL
    );
  `);

  console.log('[SQLite] Local database tables verified and indexed.');
}

/**
 * Cache server tasks locally into SQLite for offline access
 */
export async function cacheOfflineTasks(tasks: Task[]): Promise<void> {
  const database = await getDatabase();
  for (const t of tasks) {
    const taskId = t.id || t._id || '';
    const lng = t.location?.coordinates?.[0] || 0;
    const lat = t.location?.coordinates?.[1] || 0;

    await database.runAsync(
      `INSERT OR REPLACE INTO tasks (
        id, title, description, category, priority, address, site_name, 
        longitude, latitude, deadline, special_instructions, status, checklist_template, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        taskId,
        t.title,
        t.description,
        t.category,
        t.priority,
        t.location?.address || '',
        t.location?.siteName || '',
        lng,
        lat,
        t.deadline,
        t.specialInstructions || '',
        t.status,
        JSON.stringify(t.checklistTemplate || []),
        new Date().toISOString(),
      ]
    );
  }
  console.log(`[SQLite] Cached ${tasks.length} tasks for offline usage.`);
}

/**
 * Retrieve cached tasks from SQLite
 */
export async function getOfflineTasks(): Promise<Task[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<any>('SELECT * FROM tasks ORDER BY deadline ASC');

  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    description: r.description,
    category: r.category,
    priority: r.priority,
    assignedTo: '',
    assignedBy: '',
    location: {
      type: 'Point',
      coordinates: [r.longitude, r.latitude],
      address: r.address,
      siteName: r.site_name,
    },
    deadline: r.deadline,
    specialInstructions: r.special_instructions,
    status: r.status,
    checklistTemplate: JSON.parse(r.checklist_template || '[]'),
    createdAt: r.updated_at,
    updatedAt: r.updated_at,
  }));
}

/**
 * Save report to local SQLite (draft or pending_sync)
 */
export async function saveOfflineReport(report: LocalReport): Promise<void> {
  const database = await getDatabase();

  await database.runAsync(
    `INSERT OR REPLACE INTO reports (
      client_report_id, task_id, task_title, inspector_id, observations_json, 
      checklist_json, location_json, photo_urls_json, inspection_date, sync_version, 
      sync_status, review_status, supervisor_feedback, error_message, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      report.clientReportId,
      report.taskId,
      report.taskTitle,
      report.inspectorId,
      JSON.stringify(report.observations || []),
      JSON.stringify(report.checklist || []),
      JSON.stringify(report.location || {}),
      JSON.stringify(report.photoUrls || []),
      report.inspectionDate,
      report.synchronizationVersion || 1,
      report.syncStatus,
      report.reviewStatus,
      report.supervisorFeedback || '',
      report.errorMessage || '',
      new Date().toISOString(),
    ]
  );

  console.log(`[SQLite] Report ${report.clientReportId} saved with syncStatus: ${report.syncStatus}`);
}

/**
 * Get all local reports
 */
export async function getOfflineReports(): Promise<LocalReport[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<any>('SELECT * FROM reports ORDER BY updated_at DESC');

  return rows.map((r) => ({
    clientReportId: r.client_report_id,
    taskId: r.task_id,
    taskTitle: r.task_title,
    inspectorId: r.inspector_id,
    observations: JSON.parse(r.observations_json || '[]'),
    checklist: JSON.parse(r.checklist_json || '[]'),
    location: JSON.parse(r.location_json || '{}'),
    photoUrls: JSON.parse(r.photo_urls_json || '[]'),
    inspectionDate: r.inspection_date,
    synchronizationVersion: r.sync_version,
    syncStatus: r.sync_status as SyncStatus,
    reviewStatus: r.review_status as ReviewStatus,
    supervisorFeedback: r.supervisor_feedback,
    errorMessage: r.error_message,
    updatedAt: r.updated_at,
  }));
}

/**
 * Retrieve reports that need synchronization
 */
export async function getPendingSyncReports(): Promise<LocalReport[]> {
  const database = await getDatabase();
  const rows = await database.getAllAsync<any>(
    "SELECT * FROM reports WHERE sync_status IN ('pending_sync', 'sync_failed') ORDER BY updated_at ASC"
  );

  return rows.map((r) => ({
    clientReportId: r.client_report_id,
    taskId: r.task_id,
    taskTitle: r.task_title,
    inspectorId: r.inspector_id,
    observations: JSON.parse(r.observations_json || '[]'),
    checklist: JSON.parse(r.checklist_json || '[]'),
    location: JSON.parse(r.location_json || '{}'),
    photoUrls: JSON.parse(r.photo_urls_json || '[]'),
    inspectionDate: r.inspection_date,
    synchronizationVersion: r.sync_version,
    syncStatus: r.sync_status as SyncStatus,
    reviewStatus: r.review_status as ReviewStatus,
    supervisorFeedback: r.supervisor_feedback,
    errorMessage: r.error_message,
    updatedAt: r.updated_at,
  }));
}

/**
 * Update sync status
 */
export async function updateReportSyncStatus(
  clientReportId: string,
  status: SyncStatus,
  errorMessage = ''
): Promise<void> {
  const database = await getDatabase();
  await database.runAsync(
    'UPDATE reports SET sync_status = ?, error_message = ?, updated_at = ? WHERE client_report_id = ?',
    [status, errorMessage, new Date().toISOString(), clientReportId]
  );
}
