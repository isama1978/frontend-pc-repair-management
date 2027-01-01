import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { loadSession } from '../sessionStorage';
import type { LoginResponse, User } from '../types';

interface AuthState {
  accessToken: string | null;
  user: User | null;
  /** La sesión terminó sola: la pantalla de ingreso lo avisa. */
  expired: boolean;
}

const signedOut: AuthState = { accessToken: null, user: null, expired: false };

const signedIn = ({ access_token, user }: LoginResponse): AuthState => ({
  accessToken: access_token,
  user,
  expired: false,
});

/** El guardado en `localStorage` y la limpieza de la caché están en `app/store.ts`. */
const authSlice = createSlice({
  name: 'auth',
  initialState: (): AuthState => {
    const session = loadSession();
    return session ? signedIn(session) : signedOut;
  },
  reducers: {
    sessionStarted: (_state, action: PayloadAction<LoginResponse>) => signedIn(action.payload),
    sessionExpired: () => ({ ...signedOut, expired: true }),
    logout: () => signedOut,
  },
});

export const { sessionStarted, sessionExpired, logout } = authSlice.actions;
export default authSlice.reducer;
