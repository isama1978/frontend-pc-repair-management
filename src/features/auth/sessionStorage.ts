import type { LoginResponse } from './types';

const KEY = 'session';
/** Versiones anteriores guardaban solo el token. */
const LEGACY_KEY = 'token';

export function saveSession(session: LoginResponse) {
  localStorage.setItem(KEY, JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem(KEY);
  localStorage.removeItem(LEGACY_KEY);
}

/** La API no tiene `/auth/me`: sin el token y el usuario juntos, no hay sesión. */
export function loadSession(): LoginResponse | null {
  try {
    const session = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    const isValid =
      typeof session?.access_token === 'string' &&
      session.access_token !== '' &&
      typeof session.user?.id === 'string' &&
      typeof session.user.fullName === 'string' &&
      (session.user.role === 'ADMIN' || session.user.role === 'TECH');
    return isValid ? session : null;
  } catch {
    return null;
  }
}
