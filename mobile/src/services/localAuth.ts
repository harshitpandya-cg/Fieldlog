import * as LocalAuthentication from 'expo-local-authentication';

/**
 * Native Feature 7 (Part 2): Biometric Verification
 * Supports Fingerprint and Face ID unlock on supported mobile hardware.
 */
export async function checkBiometricSupport(): Promise<{
  hasHardware: boolean;
  isEnrolled: boolean;
  biometryType: string;
}> {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();

    let biometryType = 'None';
    if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
      biometryType = 'Face ID';
    } else if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
      biometryType = 'Fingerprint';
    }

    return { hasHardware, isEnrolled, biometryType };
  } catch (err) {
    console.warn('[LocalAuth] Support check error:', err);
    return { hasHardware: false, isEnrolled: false, biometryType: 'None' };
  }
}

export async function authenticateWithBiometrics(
  promptMessage = 'Unlock FieldLog to access your offline inspections'
): Promise<boolean> {
  try {
    const { hasHardware, isEnrolled } = await checkBiometricSupport();
    if (!hasHardware || !isEnrolled) return false;

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      fallbackLabel: 'Use Email & Password',
      disableDeviceFallback: false,
    });

    return result.success;
  } catch (err) {
    console.warn('[LocalAuth] Authentication error:', err);
    return false;
  }
}
