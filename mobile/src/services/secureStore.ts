import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'fieldlog_jwt_token';
const USER_KEY = 'fieldlog_user_data';
const BIOMETRIC_KEY = 'fieldlog_biometric_enabled';

/**
 * Native Feature 7: Secure Hardware Storage
 * Safely persists JWT tokens and credentials
 */
export async function saveStoredToken(token: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  } catch (e) {
    console.warn('[SecureStore] Failed to save token:', e);
  }
}

export async function getStoredToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch (e) {
    console.warn('[SecureStore] Failed to get token:', e);
    return null;
  }
}

export async function removeStoredToken(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch (e) {
    console.warn('[SecureStore] Failed to remove token:', e);
  }
}

export async function saveUserData(user: any): Promise<void> {
  try {
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
  } catch (e) {
    console.warn('[SecureStore] Failed to save user data:', e);
  }
}

export async function getUserData(): Promise<any | null> {
  try {
    const raw = await SecureStore.getItemAsync(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.warn('[SecureStore] Failed to get user data:', e);
    return null;
  }
}

export async function setBiometricEnabled(enabled: boolean): Promise<void> {
  try {
    await SecureStore.setItemAsync(BIOMETRIC_KEY, enabled ? 'true' : 'false');
  } catch (e) {
    console.warn('[SecureStore] Failed to set biometric flag:', e);
  }
}

export async function isBiometricEnabled(): Promise<boolean> {
  try {
    const val = await SecureStore.getItemAsync(BIOMETRIC_KEY);
    return val === 'true';
  } catch (e) {
    return false;
  }
}
