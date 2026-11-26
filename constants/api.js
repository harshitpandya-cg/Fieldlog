import axios from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { getStoredToken, getCustomServerUrl, saveCustomServerUrl } from './secureStore';

/**
 * Determine the candidate backend API URLs in priority order based on the runtime environment.
 */
export function getApiBaseCandidates() {
  const candidates = [];

  // 1. Web browser: localhost
  if (Platform.OS === 'web') {
    candidates.push('http://localhost:5000/api/v1');
    candidates.push('http://127.0.0.1:5000/api/v1');
  }

  // 2. Physical device or simulator connected via Expo Go / dev server
  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.manifest2?.extra?.expoClient?.hostUri ||
    Constants.manifest?.debuggerHost;

  if (hostUri) {
    const ip = hostUri.split(':')[0];
    if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
      candidates.push(`http://${ip}:5000/api/v1`);
    }
  }

  // 3. Known PC Wi-Fi LAN IPs (for physical phone over local Wi-Fi)
  candidates.push('http://192.168.1.81:5000/api/v1');
  candidates.push('http://10.227.24.216:5000/api/v1');

  // 4. Android Studio Emulator loopback
  if (Platform.OS === 'android') {
    candidates.push('http://10.0.2.2:5000/api/v1');
  }

  // 5. Standard localhost fallbacks
  candidates.push('http://localhost:5000/api/v1');
  candidates.push('http://127.0.0.1:5000/api/v1');

  // Return unique candidates preserving order
  return [...new Set(candidates)];
}

// Active working URL (auto-updates to whichever candidate succeeds first)
let activeBaseUrl = getApiBaseCandidates()[0];

export const API_BASE_URL = activeBaseUrl;
export const FALLBACK_API_URL = 'http://localhost:5000/api/v1';

export function getActiveBaseUrl() {
  return activeBaseUrl;
}

export function setActiveBaseUrl(url) {
  if (url) {
    activeBaseUrl = url;
  }
}

/**
 * Test connectivity to any candidate server URL.
 */
export async function testServerConnection(targetUrl) {
  try {
    let clean = (targetUrl || '').trim().replace(/\/+$/, '');
    if (!clean) {
      return { success: false, message: 'Server URL cannot be empty.' };
    }
    if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
      clean = `http://${clean}`;
    }
    const healthUrl = clean.endsWith('/api/v1') ? `${clean}/health` : `${clean}/api/v1/health`;
    const res = await axios.get(healthUrl, { timeout: 3500 });
    const finalBaseUrl = clean.endsWith('/api/v1') ? clean : `${clean}/api/v1`;
    return {
      success: true,
      status: res.status,
      data: res.data,
      url: finalBaseUrl,
    };
  } catch (err) {
    return {
      success: false,
      message: err.response?.data?.message || err.message || 'Server is not reachable',
    };
  }
}

/**
 * Robust request executor with automatic fallback between Custom IP, LAN IP, Emulator IP, and localhost.
 */
export async function requestWithFallback(method, path, data = null, customHeaders = {}) {
  const token = await getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...customHeaders,
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  // Load custom persisted server URL if configured
  const customUrl = await getCustomServerUrl();
  const allCandidates = [];
  if (customUrl && customUrl.trim()) {
    let clean = customUrl.trim().replace(/\/+$/, '');
    if (!clean.endsWith('/api/v1')) {
      clean = `${clean}/api/v1`;
    }
    allCandidates.push(clean);
  }
  allCandidates.push(...getApiBaseCandidates());

  const uniqueCandidates = [...new Set(allCandidates)];
  const candidates = [activeBaseUrl, ...uniqueCandidates.filter((u) => u !== activeBaseUrl)];

  let lastError = null;

  for (const baseUrl of candidates) {
    try {
      const url = `${baseUrl}${path}`;
      const response = await axios({
        method,
        url,
        data,
        headers,
        timeout: 4000,
      });
      activeBaseUrl = baseUrl; // Remember working server address
      return response;
    } catch (err) {
      lastError = err;
      // If server responded with an HTTP status code (400, 401, 403, 404, 409, 500),
      // the server WAS successfully reached! Do not fallback, return/throw the actual response.
      if (err.response) {
        activeBaseUrl = baseUrl;
        throw err;
      }
      // If Network Error or timeout, try next candidate
      console.warn(`[FieldLog API] Connection failed to ${baseUrl}${path}, trying alternative...`);
    }
  }

  throw lastError;
}

// Standard Axios client instance compatibility
export const apiClient = axios.create({
  baseURL: activeBaseUrl,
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
  register: (userData) => requestWithFallback('POST', '/auth/register', userData),
  login: (email, password) => requestWithFallback('POST', '/auth/login', { email, password }),
  getMe: () => requestWithFallback('GET', '/auth/me'),
  switchRole: (role) => requestWithFallback('POST', '/auth/switch-role', { role }),
};

export const mobileTasksApi = {
  getMyTasks: () => requestWithFallback('GET', '/tasks/my-tasks'),
  updateStatus: (taskId, status) => requestWithFallback('PATCH', `/tasks/${taskId}`, { status }),
};

export const mobileReportsApi = {
  getMyReports: () => requestWithFallback('GET', '/reports'),
  syncReport: (reportPayload) => requestWithFallback('POST', '/reports/sync', reportPayload),
  uploadPhoto: async (localUri) => {
    const formData = new FormData();
    const filename = localUri.split('/').pop() || 'photo.jpg';
    const match = /\.(\w+)$/.exec(filename);
    const type = match ? `image/${match[1]}` : 'image/jpeg';

    formData.append('photo', {
      uri: localUri,
      name: filename,
      type,
    });

    const res = await requestWithFallback('POST', '/uploads/photo', formData, {
      'Content-Type': 'multipart/form-data',
    });
    return res.data.url;
  },
};

export const supervisorApi = {
  getAllTasks: () => requestWithFallback('GET', '/tasks'),
  createTask: (taskData) => requestWithFallback('POST', '/tasks', taskData),
  getAllInspectors: () => requestWithFallback('GET', '/inspectors'),
  getAllReports: () => requestWithFallback('GET', '/reports'),
  reviewReport: (reportId, reviewStatus, feedback = '') =>
    requestWithFallback('PATCH', `/reports/${reportId}/review`, {
      reviewStatus,
      supervisorFeedback: feedback,
      feedback,
    }),
};

export const notificationsApi = {
  getNotifications: () => requestWithFallback('GET', '/notifications'),
  markAsRead: (id = 'all') => requestWithFallback('PATCH', `/notifications/${id}/read`),
};
