import { logout, sessionStarted } from '../features/auth/slice/authSlice';
import { loadSession, SESSION_KEY } from '../features/auth/sessionStorage';
import type { AppStore } from './store';

/**
 * Salir en una pestaña cierra las demás, e ingresar las pone al día. El
 * navegador avisa con `storage` solo a las pestañas que no hicieron el cambio.
 */
export function syncSessionAcrossTabs(store: AppStore): () => void {
  const onStorage = ({ key }: StorageEvent) => {
    // Sin clave, se borró todo lo guardado.
    if (key !== SESSION_KEY && key !== null) return;
    const session = loadSession();
    const { accessToken } = store.getState().auth;
    if (!session) {
      if (accessToken) store.dispatch(logout());
    } else if (session.access_token !== accessToken) {
      store.dispatch(sessionStarted(session));
    }
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}
