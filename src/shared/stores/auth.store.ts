import { create } from 'zustand';
import type { AuthResponse, AuthUser } from '@/shared/api/types';

const AUTH_STORAGE_KEY = '5mundos:session';

interface StoredSession {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

function loadInitialSession(): StoredSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (parsed.accessToken && parsed.refreshToken && parsed.user?.id) {
      return {
        accessToken: parsed.accessToken,
        refreshToken: parsed.refreshToken,
        user: parsed.user,
      };
    }
  } catch {
    // Sessão corrompida será ignorada
  }
  return null;
}

function persistSession(session: StoredSession | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (session) {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    } else {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch {
    // Ignora erro de storage
  }
}

interface AuthState {
  accessToken: string | null;
  refreshToken: string | null;
  user: AuthUser | null;
  sessionExpired: boolean;
  isAuthenticated: boolean;
  setSession: (payload: AuthResponse) => void;
  setUser: (user: AuthUser) => void;
  clearSession: (expired?: boolean) => void;
  resetSessionExpired: () => void;
}

const initial = loadInitialSession();

export const useAuthStore = create<AuthState>((set, get) => ({
  accessToken: initial?.accessToken ?? null,
  refreshToken: initial?.refreshToken ?? null,
  user: initial?.user ?? null,
  sessionExpired: false,
  isAuthenticated: Boolean(initial?.accessToken && initial?.user),

  setSession: (payload) => {
    const next: StoredSession = {
      accessToken: payload.accessToken,
      refreshToken: payload.refreshToken,
      user: payload.user,
    };
    persistSession(next);
    set({
      accessToken: next.accessToken,
      refreshToken: next.refreshToken,
      user: next.user,
      isAuthenticated: true,
      sessionExpired: false,
    });
  },

  setUser: (user) => {
    const { accessToken, refreshToken } = get();
    if (accessToken && refreshToken) {
      persistSession({ accessToken, refreshToken, user });
    }
    set({ user });
  },

  clearSession: (expired = false) => {
    persistSession(null);
    set({
      accessToken: null,
      refreshToken: null,
      user: null,
      isAuthenticated: false,
      sessionExpired: expired,
    });
  },

  resetSessionExpired: () => set({ sessionExpired: false }),
}));
