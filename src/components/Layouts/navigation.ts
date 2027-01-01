import type { UserRole } from '../../features/auth/types';

interface NavItem {
  to: string;
  /** Clave del texto en la sección `dashboard`. */
  label: 'orders' | 'users';
  /** Si falta, la ven todos. La ruta se protege aparte, con `RequireRole`. */
  role?: UserRole;
}

/** Cada sección se agrega acá cuando se construye. */
const NAV_ITEMS: NavItem[] = [
  { to: '/orders', label: 'orders' },
  { to: '/users', label: 'users', role: 'ADMIN' },
];

export const navItemsFor = (role: UserRole | undefined) =>
  NAV_ITEMS.filter((item) => !item.role || item.role === role);
