import { Outlet } from 'react-router-dom';
import { useAppSelector } from '../../app/hooks';
import type { UserRole } from '../../features/auth/types';
import { useTranslation } from '../../i18n/useTranslation';
import { MessagePage } from '../Feedback/MessagePage';

/** Evita pantallas que la API rechazaría. El control de verdad lo hace el backend. */
export function RequireRole({ role }: { role: UserRole }) {
  const userRole = useAppSelector((state) => state.auth.user?.role);
  const t = useTranslation('forbidden');
  return userRole === role ? (
    <Outlet />
  ) : (
    <MessagePage title={t.title} description={t.description} />
  );
}
