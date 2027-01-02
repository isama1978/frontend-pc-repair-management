import type { UserRole } from '../../features/auth/types';

const es = {
  title: 'Usuarios',
  name: 'Nombre',
  email: 'Correo electrónico',
  role: 'Rol',
  access: 'Acceso',
  createdAt: 'Alta',
  since: 'Desde el',
  you: '(vos)',
  active: 'Activo',
  inactive: 'Desactivado',
  search: 'Nombre o correo',
  searchHelp: 'Alcanza con una parte.',
  allRoles: 'Todos',
  includeInactive: 'Incluir desactivados',
  noMatches: 'Ningún usuario coincide.',
  roles: {
    ADMIN: 'Administrador',
    TECH: 'Técnico',
  } satisfies Record<UserRole, string>,
};

const en: typeof es = {
  title: 'Users',
  name: 'Name',
  email: 'Email',
  role: 'Role',
  access: 'Access',
  createdAt: 'Created',
  since: 'Since',
  you: '(you)',
  active: 'Active',
  inactive: 'Deactivated',
  search: 'Name or email',
  searchHelp: 'Part of it is enough.',
  allRoles: 'All',
  includeInactive: 'Include deactivated',
  noMatches: 'No users match.',
  roles: {
    ADMIN: 'Administrator',
    TECH: 'Technician',
  },
};

export const users = { es, en };
