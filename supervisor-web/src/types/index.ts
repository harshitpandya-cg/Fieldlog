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
  createdAt: string;
  updatedAt: string;
}

export interface InspectorWithStats extends User {
  stats: {
    totalTasks: number;
    completedTasks: number;
    inProgressTasks: number;
    overdueTasks: number;
  };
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

export interface ChecklistTemplateItem {
  id: string;
  text: string;
  category?: string;
  isMandatory: boolean;
}

export interface TaskLocation {
  type: 'Point';
  coordinates: [number, number]; // [lng, lat]
  address: string;
  siteName?: string;
}

export interface Task {
  id: string;
  _id?: string;
  title: string;
  description: string;
  category: TaskCategory;
  priority: TaskPriority;
  assignedTo: User | string;
  assignedBy: User | string;
  location: TaskLocation;
  deadline: string;
  specialInstructions?: string;
  status: TaskStatus;
  checklistTemplate: ChecklistTemplateItem[];
  completedReportId?: string;
  isPastDeadline?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type SeverityLevel = 'low' | 'medium' | 'high' | 'critical';
export type ChecklistItemStatus = 'completed' | 'not_completed' | 'na';
export type ReviewStatus = 'draft' | 'submitted' | 'under_review' | 'approved' | 'rejected';
export type SyncStatus = 'pending_sync' | 'syncing' | 'synced' | 'sync_failed';

export interface Observation {
  id: string;
  title: string;
  category?: string;
  description: string;
  severity: SeverityLevel;
  condition?: string;
  photos: string[];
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

export interface Report {
  id: string;
  _id?: string;
  clientReportId: string;
  taskId: Task;
  inspectorId: User;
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
  reviewStatus: ReviewStatus;
  supervisorFeedback?: string;
  reviewedBy?: User;
  reviewedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Notification {
  id: string;
  _id?: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  relatedTaskId?: string;
  relatedReportId?: string;
  isRead: boolean;
  createdAt: string;
}
