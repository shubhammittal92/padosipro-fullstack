import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * API base URL resolution order:
 * 1. EXPO_PUBLIC_API_BASE_URL env var (set at `npx expo start` time)
 * 2. `extra.apiBaseUrl` in app.json
 * 3. Platform default (Android emulator reaches host via 10.0.2.2)
 */
const DEFAULT_BASE =
  Platform.OS === 'android' ? 'http://10.0.2.2:4000' : 'http://localhost:4000';

const fromEnv =
  typeof process.env.EXPO_PUBLIC_API_BASE_URL === 'string' &&
  process.env.EXPO_PUBLIC_API_BASE_URL.length > 0
    ? process.env.EXPO_PUBLIC_API_BASE_URL
    : undefined;

const extra = (Constants.expoConfig?.extra ?? {}) as { apiBaseUrl?: string };
const fromExtra =
  typeof extra.apiBaseUrl === 'string' && extra.apiBaseUrl.length > 0
    ? extra.apiBaseUrl
    : undefined;

export const API_BASE_URL: string = fromEnv ?? fromExtra ?? DEFAULT_BASE;
