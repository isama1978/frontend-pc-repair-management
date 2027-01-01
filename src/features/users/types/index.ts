import type { PageQuery } from '../../../services/types';
import type { UserRole } from '../../auth/types';

export interface UsersQuery extends PageQuery {
  /** Parte del nombre o del correo. */
  search?: string;
  role?: UserRole;
  includeInactive?: boolean;
}
