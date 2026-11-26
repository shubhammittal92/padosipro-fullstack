import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { tokenStorage } from '../utils/secureStorage';
import { ApiError, api } from '../api/client';
import type { MeResponse } from '../api/types';

const TOKEN_KEY = 'padosipro.auth.token';

interface AuthContextValue {
  token: string | null;
  /** Whether the stored profile is complete (drives the initial app route). */
  profileComplete: boolean;
  /** True while we restore the session on launch. */
  isBootstrapping: boolean;
  me: MeResponse | null;
  signIn: (token: string, profileComplete: boolean) => Promise<void>;
  signOut: () => Promise<void>;
  setProfileComplete: (value: boolean) => void;
  refreshMe: () => Promise<MeResponse | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [profileComplete, setProfileCompleteState] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [me, setMe] = useState<MeResponse | null>(null);

  // Restore session on launch: read token, call /me, decide what's complete.
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const stored = await tokenStorage.getItemAsync(TOKEN_KEY);
        if (!stored) return;

        try {
          const profile = await api.me(stored);
          if (!active) return;
          setToken(stored);
          setMe(profile);
          setProfileCompleteState(profile.profile !== null);
        } catch (err) {
          // Auth rejected -> drop the token. Network error -> keep token but
          // fall back to the login screen; the user can retry.
          if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
            await tokenStorage.deleteItemAsync(TOKEN_KEY);
          }
        }
      } finally {
        if (active) setIsBootstrapping(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(async (nextToken: string, complete: boolean) => {
    await tokenStorage.setItemAsync(TOKEN_KEY, nextToken);
    setToken(nextToken);
    setProfileCompleteState(complete);
  }, []);

  const signOut = useCallback(async () => {
    await tokenStorage.deleteItemAsync(TOKEN_KEY);
    setToken(null);
    setMe(null);
    setProfileCompleteState(false);
  }, []);

  const setProfileComplete = useCallback((value: boolean) => {
    setProfileCompleteState(value);
  }, []);

  const refreshMe = useCallback(async (): Promise<MeResponse | null> => {
    if (!token) return null;
    const profile = await api.me(token);
    setMe(profile);
    setProfileCompleteState(profile.profile !== null);
    return profile;
  }, [token]);

  const value = useMemo<AuthContextValue>(
    () => ({
      token,
      profileComplete,
      isBootstrapping,
      me,
      signIn,
      signOut,
      setProfileComplete,
      refreshMe,
    }),
    [token, profileComplete, isBootstrapping, me, signIn, signOut, setProfileComplete, refreshMe],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
