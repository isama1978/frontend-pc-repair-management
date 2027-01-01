import type { UserRole } from '../../features/auth/types';

const es = {
  roles: {
    ADMIN: 'Administrador',
    TECH: 'Técnico',
  } satisfies Record<UserRole, string>,
};

const en: typeof es = {
  roles: {
    ADMIN: 'Administrator',
    TECH: 'Technician',
  },
};

export const users = { es, en };
