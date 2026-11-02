export type UserRole = 'supervisor' | 'inspector';

export interface User {
  id: string;
  _id?: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  department?: string;
  isActive: boolean;
}

export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';
export type TaskCategory =
  | 'road_potholes'
  | 'drainage_systems'
  | 'streetlights'
  | 'public_facilities'
  | 'construction'
  | 'general_maintenance';

export type TaskStatus =
  | 'assigned'
  | 'accepted'
  | 'in_progress'
  | 'submitted'
  | 'completed'
  | 'overdue'
  | 'cancelled';

export interface ChecklistItemTemplate {
  id: string;
  text: string;
  category?: string;
  isMandatory: boolean;
}

export interface Task {
  id: string;
  _id?: string;
  title: string;
  description: string;
  category: TaskCategory;
  priority: TaskPriority;
  assignedTo: string | User;
  assignedBy: string | User;
  location: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
    address: string;
    siteName?: string;
  };
  deadline: string;
  specialInstructions?: string;
  status: TaskStatus;
  checklistTemplate: ChecklistItemTemplate[];
  createdAt: string;
  updatedAt: string;
}

export type SeverityLevel = 'low' | 'medium' | 'high' | 'critical';
export type ChecklistItemStatus = 'completed' | 'not_completed' | 'na';
export type SyncStatus = 'pending_sync' | 'syncing' | 'synced' | 'sync_failed';
export type ReviewStatus = 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected';

export interface Observation {
  id: string;
  title: string;
  category?: string;
  description: string;
  severity: SeverityLevel;
  condition?: string;
  photos: string[]; // Local file URIs when offline; cloud URLs after sync
  location?: {
    latitude?: number;
    longitude?: number;
    accuracy?: number;
  };
  capturedAt?: string;
}

export interface ChecklistResponse {
  itemId: string;
  text: string;
  status: ChecklistItemStatus;
  notes?: string;
}

export interface LocalReport {
  clientReportId: string; // UUID v4
  taskId: string;
  taskTitle: string;
  inspectorId: string;
  observations: Observation[];
  checklist: ChecklistResponse[];
  location: {
    latitude: number;
    longitude: number;
    accuracy?: number;
    address?: string;
  };
  photoUrls: string[];
  inspectionDate: string;
  synchronizationVersion: number;
  syncStatus: SyncStatus;
  reviewStatus: ReviewStatus;
  supervisorFeedback?: string;
  errorMessage?: string;
  updatedAt: string;
}
