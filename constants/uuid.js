/**
 * Universal RFC4122 Version 4 UUID Generator
 * Fully compatible with React Native (Hermes / JSC) without requiring
 * external polyfills or native crypto.getRandomValues().
 */
export function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export const uuidv4 = generateUUID;
export default generateUUID;
