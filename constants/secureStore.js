import * as SecureStore from 'expo-secure-store';

const TOKEN_KEY = 'fieldlog_jwt_token';
const USER_KEY = 'fieldlog_user_data';
const BIOMETRIC_KEY = 'fieldlog_biometric_enabled';
const BIOMETRIC_CREDS_KEY = 'fieldlog_biometric_credentials';
const CUSTOM_SERVER_URL_KEY = 'fieldlog_custom_server_url';

/**
 * Native Feature 7: Secure Hardware Storage
 * Safely persists JWT tokens and credentials via Hardware Keystore / iOS Keychain
 */
export async function saveStoredToken(token) {
  try {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  } catch (e) {
    console.warn('[SecureStore] Failed to save token:', e);
  }
}

export async function getStoredToken() {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch (e) {
    console.warn('[SecureStore] Failed to get token:', e);
    return null;
  }
}

export async function removeStoredToken() {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch (e) {
    console.warn('[SecureStore] Failed to remove token:', e);
  }
}

export async function saveUserData(user) {
  try {
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(user));
  } catch (e) {
    console.warn('[SecureStore] Failed to save user data:', e);
  }
}

export async function getUserData() {
  try {
    const raw = await SecureStore.getItemAsync(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.warn('[SecureStore] Failed to get user data:', e);
    return null;
  }
}

export async function setBiometricEnabled(enabled) {
  try {
    await SecureStore.setItemAsync(BIOMETRIC_KEY, enabled ? 'true' : 'false');
  } catch (e) {
    console.warn('[SecureStore] Failed to set biometric flag:', e);
  }
}

export async function isBiometricEnabled() {
  try {
    const val = await SecureStore.getItemAsync(BIOMETRIC_KEY);
    return val === 'true';
  } catch (e) {
    return false;
  }
}

/**
 * Biometric Vault: Securely retains token and user payload specifically
 * for hardware Face ID and Fingerprint unlocking even when session is locked.
 */
export async function saveBiometricCredentials(token, user) {
  try {
    await SecureStore.setItemAsync(
      BIOMETRIC_CREDS_KEY,
      JSON.stringify({ token, user, savedAt: new Date().toISOString() })
    );
  } catch (e) {
    console.warn('[SecureStore] Failed to save biometric credentials:', e);
  }
}

export async function getBiometricCredentials() {
  try {
    const raw = await SecureStore.getItemAsync(BIOMETRIC_CREDS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    console.warn('[SecureStore] Failed to read biometric credentials:', e);
    return null;
  }
}

export async function clearBiometricCredentials() {
  try {
    await SecureStore.deleteItemAsync(BIOMETRIC_CREDS_KEY);
  } catch (e) {
    console.warn('[SecureStore] Failed to clear biometric credentials:', e);
  }
}

/**
 * Custom Backend Server URL:
 * Allows user to configure the backend server address (e.g., custom Wi-Fi IP, ngrok, or cloud URL)
 * directly in the standalone APK without rebuilding the app.
 */
export async function saveCustomServerUrl(url) {
  try {
    if (!url || !url.trim()) {
      await SecureStore.deleteItemAsync(CUSTOM_SERVER_URL_KEY);
    } else {
      await SecureStore.setItemAsync(CUSTOM_SERVER_URL_KEY, url.trim());
    }
  } catch (e) {
    console.warn('[SecureStore] Failed to save custom server URL:', e);
  }
}

export async function getCustomServerUrl() {
  try {
    return await SecureStore.getItemAsync(CUSTOM_SERVER_URL_KEY);
  } catch (e) {
    console.warn('[SecureStore] Failed to get custom server URL:', e);
    return null;
  }
}

export async function clearCustomServerUrl() {
  try {
    await SecureStore.deleteItemAsync(CUSTOM_SERVER_URL_KEY);
  } catch (e) {
    console.warn('[SecureStore] Failed to clear custom server URL:', e);
  }
}
