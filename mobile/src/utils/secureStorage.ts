import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * Token storage that works on every platform.
 *
 * On native (iOS/Android) it uses the device keystore via expo-secure-store.
 * On web, where SecureStore is unavailable, it falls back to localStorage so
 * the same session-persistence logic runs in a browser (useful for local dev
 * and demos). The API mirrors the SecureStore methods the app already uses.
 */
export const tokenStorage = {
  async getItemAsync(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      try {
        return globalThis.localStorage?.getItem(key) ?? null;
      } catch {
        return null;
      }
    }
    return SecureStore.getItemAsync(key);
  },

  async setItemAsync(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      try {
        globalThis.localStorage?.setItem(key, value);
      } catch {
        /* storage unavailable (e.g. private mode) — session just won't persist */
      }
      return;
    }
    await SecureStore.setItemAsync(key, value);
  },

  async deleteItemAsync(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      try {
        globalThis.localStorage?.removeItem(key);
      } catch {
        /* no-op */
      }
      return;
    }
    await SecureStore.deleteItemAsync(key);
  },
};
