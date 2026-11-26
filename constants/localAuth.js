import * as LocalAuthentication from 'expo-local-authentication';

/**
 * Native Feature 7 (Part 2): Biometric Verification
 * Supports Fingerprint, Face ID, and Device Passcode on mobile hardware.
 */
export async function checkBiometricSupport() {
  try {
    const hasHardware = await LocalAuthentication.hasHardwareAsync();
    const isEnrolled = await LocalAuthentication.isEnrolledAsync();
    const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();

    let biometryType = 'Biometrics';
    if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
      biometryType = 'Face ID';
    } else if (supportedTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
      biometryType = 'Fingerprint';
    } else if (supportedTypes.includes(LocalAuthentication.AuthenticationType.IRIS)) {
      biometryType = 'Iris Recognition';
    }

    return {
      hasHardware,
      isEnrolled,
      biometryType,
      available: hasHardware && isEnrolled,
    };
  } catch (err) {
    console.warn('[LocalAuth] Biometric support check error:', err);
    return {
      hasHardware: false,
      isEnrolled: false,
      biometryType: 'None',
      available: false,
    };
  }
}

/**
 * Perform native biometric prompt (Fingerprint / Face ID).
 * Returns structured result with helpful error explanations.
 */
export async function authenticateWithBiometrics(
  promptMessage = 'Verify your identity to access FieldLog'
) {
  try {
    const support = await checkBiometricSupport();

    if (!support.hasHardware) {
      return {
        success: false,
        error: 'NO_HARDWARE',
        message: 'This device does not have biometric hardware (Fingerprint or Face ID).',
      };
    }

    if (!support.isEnrolled) {
      return {
        success: false,
        error: 'NOT_ENROLLED',
        message:
          'No biometric credentials (fingerprint or face) are enrolled on this device. Please enroll in your device Settings.',
      };
    }

    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      fallbackLabel: 'Use Device Passcode',
      cancelLabel: 'Cancel',
      disableDeviceFallback: false,
    });

    if (result.success) {
      return {
        success: true,
        biometryType: support.biometryType,
        message: `${support.biometryType} verified successfully.`,
      };
    }

    if (result.error === 'user_cancel' || result.error === 'app_cancel') {
      return {
        success: false,
        error: 'USER_CANCEL',
        message: 'Biometric verification was cancelled.',
      };
    }

    if (result.error === 'lockout') {
      return {
        success: false,
        error: 'LOCKOUT',
        message: 'Too many failed biometric attempts. Please enter your device passcode or password.',
      };
    }

    return {
      success: false,
      error: result.error || 'FAILED',
      message: result.warning || 'Biometric authentication was not recognized. Please try again.',
    };
  } catch (err) {
    console.warn('[LocalAuth] Authentication error:', err);
    return {
      success: false,
      error: 'EXCEPTION',
      message: err.message || 'An unexpected error occurred during biometric verification.',
    };
  }
}
