import axios from 'axios';
import { Task, Report, User, InspectorWithStats, Notification } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor to inject JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('fieldlog_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor to handle session expiration gracefully
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !window.location.pathname.includes('/login')) {
      localStorage.removeItem('fieldlog_token');
      localStorage.removeItem('fieldlog_user');
      window.location.href = '/login?expired=true';
    }
    return Promise.reject(error);
  }
);

// Auth endpoints
export const authApi = {
  login: (credentials: { email: string; password: string }) =>
    api.post<{ success: boolean; token: string; user: User; message: string }>('/auth/login', credentials),
  getMe: () => api.get<{ success: boolean; user: User }>('/auth/me'),
  logout: () => api.post('/auth/logout'),
  registerInspector: (data: { name: string; email: string; password: string; phone?: string; department?: string }) =>
    api.post<{ success: boolean; inspector: User; message: string }>('/auth/register-inspector', data),
};

// Inspectors endpoints
export const inspectorsApi = {
  getAll: (params?: { search?: string; isActive?: boolean }) =>
    api.get<{ success: boolean; count: number; inspectors: InspectorWithStats[] }>('/inspectors', { params }),
  getById: (id: string) =>
    api.get<{ success: boolean; inspector: InspectorWithStats; tasks: Task[]; reports: Report[] }>(`/inspectors/${id}`),
  update: (id: string, data: Partial<User>) =>
    api.patch<{ success: boolean; inspector: User }>(`/inspectors/${id}`, data),
};

// Tasks endpoints
export const tasksApi = {
  getAll: (params?: { status?: string; priority?: string; category?: string; search?: string; assignedTo?: string }) =>
    api.get<{ success: boolean; count: number; tasks: Task[] }>('/tasks', { params }),
  getById: (id: string) =>
    api.get<{ success: boolean; task: Task }>(`/tasks/${id}`),
  create: (data: Partial<Task>) =>
    api.post<{ success: boolean; task: Task; message: string }>('/tasks', data),
  update: (id: string, data: Partial<Task>) =>
    api.patch<{ success: boolean; task: Task; message: string }>(`/tasks/${id}`, data),
  assign: (id: string, assignedTo: string) =>
    api.patch<{ success: boolean; task: Task; message: string }>(`/tasks/${id}/assign`, { assignedTo }),
};

// Reports endpoints
export const reportsApi = {
  getAll: (params?: { status?: string; inspectorId?: string; taskId?: string }) =>
    api.get<{ success: boolean; count: number; reports: Report[] }>('/reports', { params }),
  getById: (id: string) =>
    api.get<{ success: boolean; report: Report }>(`/reports/${id}`),
  review: (id: string, decision: { reviewStatus: 'approved' | 'rejected'; supervisorFeedback?: string }) =>
    api.patch<{ success: boolean; report: Report; message: string }>(`/reports/${id}/review`, decision),
};

// Notifications endpoints
export const notificationsApi = {
  getAll: () =>
    api.get<{ success: boolean; unreadCount: number; notifications: Notification[] }>('/notifications'),
  markAsRead: (id: string) =>
    api.patch<{ success: boolean }>(`/notifications/${id}/read`),
};
