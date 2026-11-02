import { create } from 'zustand';
import { User } from '../types';
import {
  saveStoredToken,
  getStoredToken,
  removeStoredToken,
  saveUserData,
  getUserData,
  isBiometricEnabled,
  setBiometricEnabled,
} from '../services/secureStore';
import { mobileAuthApi } from '../services/api';
import { authenticateWithBiometrics } from '../services/localAuth';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  biometricsSupported: boolean;
  biometricsEnabled: boolean;
  initializeAuth: () => Promise<void>;
  login: (email: string, password: string) => Promise<{ success: boolean; message: string }>;
  loginWithBiometrics: () => Promise<boolean>;
  toggleBiometrics: () => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,
  biometricsSupported: true,
  biometricsEnabled: false,

  initializeAuth: async () => {
    try {
      const token = await getStoredToken();
      const user = await getUserData();
      const bioEnabled = await isBiometricEnabled();

      if (token && user) {
        set({
          token,
          user,
          isAuthenticated: true,
          biometricsEnabled: bioEnabled,
          isLoading: false,
        });
      } else {
        set({
          token: null,
          user: null,
          isAuthenticated: false,
          biometricsEnabled: bioEnabled,
          isLoading: false,
        });
      }
    } catch (err) {
      console.warn('[AuthStore] Initialization failed:', err);
      set({ isLoading: false });
    }
  },

  login: async (email: string, password: string) => {
    try {
      set({ isLoading: true });
      const res = await mobileAuthApi.login(email, password);
      if (res.data.success) {
        const { token, user } = res.data;

        await saveStoredToken(token);
        await saveUserData(user);

        set({
          user,
          token,
          isAuthenticated: true,
          isLoading: false,
        });
        return { success: true, message: res.data.message };
      }
      set({ isLoading: false });
      return { success: false, message: res.data.message || 'Login failed.' };
    } catch (err: any) {
      set({ isLoading: false });
      const msg =
        err.response?.data?.message ||
        "Unable to connect to FieldLog servers. If you've logged in before, your offline data is safe.";
      return { success: false, message: msg };
    }
  },

  loginWithBiometrics: async () => {
    const success = await authenticateWithBiometrics(
      'Authenticate to access your FieldLog offline reports'
    );
    if (success) {
      const user = await getUserData();
      const token = await getStoredToken();
      if (user && token) {
        set({ user, token, isAuthenticated: true });
        return true;
      }
    }
    return false;
  },

  toggleBiometrics: async () => {
    const nextState = !get().biometricsEnabled;
    await setBiometricEnabled(nextState);
    set({ biometricsEnabled: nextState });
  },

  logout: async () => {
    await removeStoredToken();
    set({
      user: null,
      token: null,
      isAuthenticated: false,
    });
  },
}));
