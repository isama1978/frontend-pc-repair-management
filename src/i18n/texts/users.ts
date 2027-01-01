import type { UserRole } from '../../features/auth/types';

const es = {
  title: 'Usuarios',
  comingSoon: 'Esta sección está en construcción.',
  roles: {
    ADMIN: 'Administrador',
    TECH: 'Técnico',
  } satisfies Record<UserRole, string>,
};

const en: typeof es = {
  title: 'Users',
  comingSoon: 'This section is under construction.',
  roles: {
    ADMIN: 'Administrator',
    TECH: 'Technician',
  },
};

export const users = { es, en };
