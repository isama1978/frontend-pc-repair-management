import { useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAppSelector } from '../../app/hooks';
import { wantedState } from '../../features/auth/wantedPath';

/** Sin sesión, lleva al ingreso y recuerda la página para volver a ella. */
export function ProtectedRoute() {
  const location = useLocation();
  const isAuthenticated = useAppSelector((state) => state.auth.accessToken !== null);
  const userId = useAppSelector((state) => state.auth.user?.id);
  const expired = useAppSelector((state) => state.auth.expired);
  const [hadSession] = useState(isAuthenticated);

  // La clave descarta filtros y formularios a medio llenar si cambia la cuenta.
  if (isAuthenticated) return <Outlet key={userId} />;

  // Quien cierra su sesión no dejó nada pendiente: la próxima persona empieza en el inicio.
  const signedOut = hadSession && !expired;
  return <Navigate to="/login" replace state={signedOut ? null : wantedState(location)} />;
}
