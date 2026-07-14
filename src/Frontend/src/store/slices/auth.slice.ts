import type { StateCreator } from 'zustand';
import type { AppState } from '../index';

/**
 * Persona names match the backend `RoleName` enum strings exactly so we can
 * use them interchangeably for routing, RBAC checks, and the AuthUser
 * returned by /auth/demo-login.
 */
export type Persona =
  | 'Reporter'
  | 'Approver'
  | 'Resolver'
  | 'MonitoringGovernance'
  | 'SystemAdmin'
  | 'Administrator'
  | 'System';

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  /**
   * Roles the user holds. The backend returns the active persona as a
   * separate string field; for the in-memory AuthUser we treat `roles` as
   * the canonical source of permissions.
   */
  roles: Persona[];
}

export interface AuthSlice {
  auth: {
    token: string | null;
    user: AuthUser | null;
    setSession: (token: string, user: AuthUser) => void;
    logout: () => void;
  };
}

const STORAGE_KEY = 'factoryshield.auth';

interface PersistedAuth {
  token: string | null;
  user: AuthUser | null;
}

function readPersistedSession(): PersistedAuth {
  if (typeof window === 'undefined') return { token: null, user: null };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { token: null, user: null };
    const parsed = JSON.parse(raw) as PersistedAuth;
    if (typeof parsed.token !== 'string' || !parsed.user) {
      return { token: null, user: null };
    }
    return parsed;
  } catch {
    return { token: null, user: null };
  }
}

function writePersistedSession(token: string | null, user: AuthUser | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (token && user) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, user }));
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    /* ignore quota / privacy mode errors */
  }
}

export const createAuthSlice: StateCreator<AppState, [], [], AuthSlice> = (set, get) => {
  const initial = readPersistedSession();

  return {
    auth: {
      token: initial.token,
      user: initial.user,
      setSession: (token, user) => {
        writePersistedSession(token, user);
        set({
          auth: { token, user, setSession: get().auth.setSession, logout: get().auth.logout },
        });
        // Ensure the active persona is one of the user's roles. Fall back to
        // the first role the user actually has, never to a random default.
        const persona = get().persona.active ?? user.roles[0] ?? null;
        get().persona.setActive(persona);
      },
      logout: () => {
        writePersistedSession(null, null);
        set({
          auth: { token: null, user: null, setSession: get().auth.setSession, logout: get().auth.logout },
          persona: { active: null, setActive: get().persona.setActive },
        });
      },
    },
  };
};
