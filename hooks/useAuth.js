import { create } from 'zustand';
import {
  saveStoredToken,
  getStoredToken,
  removeStoredToken,
  saveUserData,
  getUserData,
  isBiometricEnabled,
  setBiometricEnabled,
  saveBiometricCredentials,
  getBiometricCredentials,
  clearBiometricCredentials,
} from '../constants/secureStore';
import { mobileAuthApi } from '../constants/api';
import { authenticateWithBiometrics, checkBiometricSupport } from '../constants/localAuth';

export const useAuthStore = create((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,
  biometricsSupported: true,
  biometricsEnabled: false,
  hasSavedBiometricAccount: false,

  initializeAuth: async () => {
    try {
      const token = await getStoredToken();
      const user = await getUserData();
      const bioEnabled = await isBiometricEnabled();
      const savedCreds = await getBiometricCredentials();
      const support = await checkBiometricSupport();

      const hasSavedBio = Boolean(savedCreds && savedCreds.token && savedCreds.user);

      if (token && user) {
        set({
          token,
          user,
          isAuthenticated: true,
          biometricsEnabled: bioEnabled,
          biometricsSupported: support.hasHardware,
          hasSavedBiometricAccount: hasSavedBio,
          isLoading: false,
        });
      } else {
        set({
          token: null,
          user: null,
          isAuthenticated: false,
          biometricsEnabled: bioEnabled,
          biometricsSupported: support.hasHardware,
          hasSavedBiometricAccount: hasSavedBio,
          isLoading: false,
        });
      }
    } catch (err) {
      console.warn('[AuthStore] Initialization failed:', err);
      set({ isLoading: false });
    }
  },

  register: async (userData) => {
    try {
      set({ isLoading: true });
      const res = await mobileAuthApi.register(userData);
      if (res.data.success) {
        const { token, user } = res.data;

        await saveStoredToken(token);
        await saveUserData(user);
        // Persist biometric credentials so user can immediately unlock with Face ID/Fingerprint
        await saveBiometricCredentials(token, user);
        await setBiometricEnabled(true);

        set({
          user,
          token,
          isAuthenticated: true,
          biometricsEnabled: true,
          hasSavedBiometricAccount: true,
          isLoading: false,
        });
        return { success: true, message: res.data.message, user };
      }
      set({ isLoading: false });
      return {
        success: false,
        userExists: res.data.userExists,
        message: res.data.message || 'Registration failed.',
      };
    } catch (err) {
      set({ isLoading: false });
      const userExists = err.response?.status === 409 || err.response?.data?.userExists;
      const msg =
        err.response?.data?.message ||
        'Unable to connect to FieldLog servers. Please check your internet connection.';
      return { success: false, userExists, message: msg };
    }
  },

  login: async (email, password) => {
    try {
      set({ isLoading: true });
      const res = await mobileAuthApi.login(email, password);
      if (res.data.success) {
        const { token, user } = res.data;

        await saveStoredToken(token);
        await saveUserData(user);
        // Persist biometric credentials
        await saveBiometricCredentials(token, user);
        await setBiometricEnabled(true);

        set({
          user,
          token,
          isAuthenticated: true,
          biometricsEnabled: true,
          hasSavedBiometricAccount: true,
          isLoading: false,
        });
        return { success: true, message: res.data.message, user };
      }
      set({ isLoading: false });
      return { success: false, message: res.data.message || 'Login failed.' };
    } catch (err) {
      set({ isLoading: false });
      const msg =
        err.response?.data?.message ||
        "Unable to connect to FieldLog servers. If you've logged in before, your offline data is safe.";
      return { success: false, message: msg };
    }
  },

  loginWithBiometrics: async () => {
    try {
      // 1. Check if biometric credentials exist in hardware vault
      const creds = await getBiometricCredentials();
      if (!creds || !creds.token || !creds.user) {
        return {
          success: false,
          message:
            'No biometric credentials saved on this device yet. Please sign in with your email and password once to register biometrics.',
        };
      }

      // 2. Perform native hardware biometric verification
      const authResult = await authenticateWithBiometrics(
        `Unlock FieldLog for ${creds.user.name || 'Personnel'}`
      );

      if (!authResult.success) {
        return {
          success: false,
          message: authResult.message || 'Biometric authentication was not recognized.',
        };
      }

      // 3. Biometric verified! Restore session
      await saveStoredToken(creds.token);
      await saveUserData(creds.user);

      set({
        user: creds.user,
        token: creds.token,
        isAuthenticated: true,
        biometricsEnabled: true,
        hasSavedBiometricAccount: true,
        isLoading: false,
      });

      return {
        success: true,
        message: `Welcome back, ${creds.user.name}!`,
        user: creds.user,
      };
    } catch (err) {
      console.warn('[AuthStore] Biometric login error:', err);
      return {
        success: false,
        message: err.message || 'Biometric authentication encountered an error.',
      };
    }
  },

  toggleBiometrics: async () => {
    const current = get().biometricsEnabled;
    const next = !current;
    await setBiometricEnabled(next);

    if (next) {
      const { user, token } = get();
      if (user && token) {
        await saveBiometricCredentials(token, user);
        set({ biometricsEnabled: true, hasSavedBiometricAccount: true });
        return { success: true, message: 'Biometric unlock enabled.' };
      }
    } else {
      await clearBiometricCredentials();
      set({ biometricsEnabled: false, hasSavedBiometricAccount: false });
      return { success: true, message: 'Biometric credentials cleared.' };
    }
  },

  switchRole: async (newRole) => {
    try {
      set({ isLoading: true });
      const res = await mobileAuthApi.switchRole(newRole);
      if (res.data?.success) {
        const { token, user } = res.data;
        await saveStoredToken(token);
        await saveUserData(user);
        await saveBiometricCredentials(token, user);
        set({ user, token, isLoading: false });
        return { success: true, message: res.data.message, user };
      }
      set({ isLoading: false });
      return { success: false, message: res.data?.message || 'Failed to switch role.' };
    } catch (err) {
      set({ isLoading: false });
      return {
        success: false,
        message: err.response?.data?.message || 'Could not switch operational role.',
      };
    }
  },

  logout: async () => {
    // Clears active session token (biometric credential remains safely in Hardware Keystore for fast re-unlock)
    await removeStoredToken();
    set({
      user: null,
      token: null,
      isAuthenticated: false,
    });
  },
}));

export default useAuthStore;
