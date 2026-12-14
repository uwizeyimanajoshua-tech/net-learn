export interface SessionUser {
  id: string;
  email: string;
  username: string;
  role: 'admin' | 'teacher' | 'student' | string;
  isVerified?: boolean;
  verified?: boolean;
  avatar?: string;
  photoURL?: string;
  authProvider?: string;
  createdAt?: string;
}

export const GUEST_USER: SessionUser = {
  id: 'usr_student',
  email: 'student@joshnet.rw',
  username: 'Guest Student',
  role: 'student',
  isVerified: true,
};

export const GUEST_TOKEN = 'mock_jwt_usr_student';

const USER_STORAGE_KEYS = ['joshnet_user', 'nexalearn_user', 'netlearn_user'];
const TOKEN_STORAGE_KEYS = ['joshnet_token', 'nexalearn_token', 'netlearn_token'];
const EXTRA_STORAGE_KEYS = ['joshnet_active_session'];
const LOGOUT_MARKER_KEY = 'joshnet_logged_out';

const SESSION_COOKIE_NAMES = [
  'joshnet_session',
  'joshnet_token',
  'joshnet_user',
  'netlearn_session',
  'netlearn_token',
  'nexalearn_session',
  'nexalearn_token',
];

export function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function setClientCookie(name: string, value: string, maxAgeSeconds: number = 60 * 60 * 24 * 7) {
  if (typeof document === 'undefined') return;
  const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';
  const secureFlag = isHttps ? '; Secure' : '';
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${maxAgeSeconds}; Path=/; SameSite=Lax${secureFlag}`;
}

function expireClientCookie(name: string) {
  if (typeof document === 'undefined') return;
  const expiry = 'Expires=Thu, 01 Jan 1970 00:00:00 GMT; Max-Age=0';
  const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';
  document.cookie = `${name}=; ${expiry}; Path=/; SameSite=Lax`;
  if (isHttps) {
    document.cookie = `${name}=; ${expiry}; Path=/; SameSite=Lax; Secure`;
  }
  if (typeof window !== 'undefined' && window.location.hostname) {
    document.cookie = `${name}=; ${expiry}; Path=/; Domain=${window.location.hostname}; SameSite=Lax`;
    if (isHttps) {
      document.cookie = `${name}=; ${expiry}; Path=/; Domain=${window.location.hostname}; SameSite=Lax; Secure`;
    }
  }
}

export function isExplicitlyLoggedOut(): boolean {
  try {
    return (
      localStorage.getItem(LOGOUT_MARKER_KEY) === 'true' ||
      sessionStorage.getItem(LOGOUT_MARKER_KEY) === 'true'
    );
  } catch {
    return false;
  }
}

export function saveSession(userData: SessionUser, userToken: string): void {
  if (!userData || !userData.id || userData.id === GUEST_USER.id) {
    clearSessionAndCookies();
    return;
  }

  try {
    localStorage.removeItem(LOGOUT_MARKER_KEY);
    sessionStorage.removeItem(LOGOUT_MARKER_KEY);

    const serializedUser = JSON.stringify(userData);
    for (const key of USER_STORAGE_KEYS) {
      localStorage.setItem(key, serializedUser);
    }
    for (const key of TOKEN_STORAGE_KEYS) {
      localStorage.setItem(key, userToken);
    }
    localStorage.setItem(
      'joshnet_active_session',
      JSON.stringify({ userId: userData.id, role: userData.role, updatedAt: new Date().toISOString() })
    );
  } catch (err) {
    console.warn('[Session] Storage write notice:', err);
  }

  try {
    const compactUser = JSON.stringify({
      id: userData.id,
      email: userData.email,
      username: userData.username,
      role: userData.role,
      isVerified: userData.isVerified ?? userData.verified ?? true,
    });
    setClientCookie('joshnet_user', compactUser);
    setClientCookie('joshnet_session', compactUser);
  } catch (err) {
    console.warn('[Session] Cookie write notice:', err);
  }
}

export function getStoredSession(): {
  user: SessionUser;
  token: string;
  isAuthenticated: boolean;
} {
  if (isExplicitlyLoggedOut()) {
    return { user: GUEST_USER, token: GUEST_TOKEN, isAuthenticated: false };
  }

  try {
    let parsedUser: SessionUser | null = null;
    for (const key of USER_STORAGE_KEYS) {
      const raw = localStorage.getItem(key);
      if (raw) {
        try {
          const candidate = JSON.parse(raw);
          if (candidate && candidate.id && candidate.id !== GUEST_USER.id) {
            parsedUser = candidate;
            break;
          }
        } catch {
          // Ignore malformed entry
        }
      }
    }

    if (!parsedUser) {
      const cookieRaw = getCookie('joshnet_session') || getCookie('joshnet_user');
      if (cookieRaw) {
        try {
          const candidate = JSON.parse(cookieRaw);
          if (candidate && candidate.id && candidate.id !== GUEST_USER.id) {
            parsedUser = candidate;
          }
        } catch {
          // Ignore malformed cookie
        }
      }
    }

    if (parsedUser) {
      let savedToken = '';
      for (const key of TOKEN_STORAGE_KEYS) {
        const val = localStorage.getItem(key);
        if (val) {
          savedToken = val;
          break;
        }
      }
      if (!savedToken) {
        savedToken = getCookie('joshnet_token') || `jwt_${parsedUser.id}`;
      }
      return {
        user: parsedUser,
        token: savedToken,
        isAuthenticated: true,
      };
    }
  } catch (err) {
    console.warn('[Session] Read notice:', err);
  }

  return { user: GUEST_USER, token: GUEST_TOKEN, isAuthenticated: false };
}

export function clearSessionAndCookies(): void {
  try {
    localStorage.setItem(LOGOUT_MARKER_KEY, 'true');
    sessionStorage.setItem(LOGOUT_MARKER_KEY, 'true');

    for (const key of [...USER_STORAGE_KEYS, ...TOKEN_STORAGE_KEYS, ...EXTRA_STORAGE_KEYS]) {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    }
  } catch (err) {
    console.warn('[Session] Storage clear notice:', err);
  }

  try {
    for (const cookieName of SESSION_COOKIE_NAMES) {
      expireClientCookie(cookieName);
    }

    if (typeof document !== 'undefined' && document.cookie) {
      const cookies = document.cookie.split(';');
      for (const cookie of cookies) {
        const eqIdx = cookie.indexOf('=');
        const name = (eqIdx > -1 ? cookie.slice(0, eqIdx) : cookie).trim();
        if (
          name &&
          (name.startsWith('joshnet_') ||
            name.startsWith('netlearn_') ||
            name.startsWith('nexalearn_') ||
            name === 'session' ||
            name === 'token')
        ) {
          expireClientCookie(name);
        }
      }
    }
  } catch (err) {
    console.warn('[Session] Cookie clear notice:', err);
  }
}
