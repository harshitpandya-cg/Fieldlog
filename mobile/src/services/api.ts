import axios from 'axios';
import { getStoredToken } from './secureStore';
import { Task, LocalReport } from '../types';

// For local testing: on Android emulator, 10.0.2.2 points to host machine; on real device or web, use local IP
// We allow configuring API URL or default to localhost:5000 / 10.0.2.2:5000
export const API_BASE_URL = 'http://10.0.2.2:5000/api/v1';
export const FALLBACK_API_URL = 'http://localhost:5000/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(async (config) => {
  const token = await getStoredToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const mobileAuthApi = {
  login: async (email: string, password: string) => {
    try {
      return await apiClient.post('/auth/login', { email, password });
    } catch (err: any) {
      // Try fallback URL if 10.0.2.2 fails (e.g. running on web/desktop)
      if (err.message?.includes('Network Error')) {
        return await axios.post(`${FALLBACK_API_URL}/auth/login`, { email, password });
      }
      throw err;
    }
  },
  getMe: () => apiClient.get('/auth/me'),
};

export const mobileTasksApi = {
  getMyTasks: async () => {
    try {
      return await apiClient.get<{ success: boolean; count: number; tasks: Task[] }>('/tasks/my-tasks');
    } catch (err: any) {
      if (err.message?.includes('Network Error')) {
        const token = await getStoredToken();
        return await axios.get<{ success: boolean; count: number; tasks: Task[] }>(
          `${FALLBACK_API_URL}/tasks/my-tasks`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }
      throw err;
    }
  },
  updateStatus: (taskId: string, status: 'accepted' | 'in_progress') =>
    apiClient.patch(`/tasks/${taskId}`, { status }),
};

export const mobileReportsApi = {
  syncReport: async (reportPayload: any) => {
    try {
      return await apiClient.post('/reports/sync', reportPayload);
    } catch (err: any) {
      if (err.message?.includes('Network Error')) {
        const token = await getStoredToken();
        return await axios.post(`${FALLBACK_API_URL}/reports/sync`, reportPayload, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }
      throw err;
    }
  },
  uploadPhoto: async (localUri: string) => {
    const formData = new FormData();
    const filename = localUri.split('/').pop() || 'photo.jpg';
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : 'image/jpeg';

    formData.append('photo', {
      uri: localUri,
      name: filename,
      type,
    } as any);

    const token = await getStoredToken();
    try {
      const res = await apiClient.post('/uploads/photo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data.url;
    } catch (err: any) {
      if (err.message?.includes('Network Error')) {
        const res = await axios.post(`${FALLBACK_API_URL}/uploads/photo`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data',
            Authorization: `Bearer ${token}`,
          },
        });
        return res.data.url;
      }
      throw err;
    }
  },
};
