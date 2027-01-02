import type { PageQuery } from '../../../services/types';

export interface Client {
  id: string;
  /** Admite letras. */
  dni: string;
  /** Con minúscula, a diferencia de `User.fullName`. */
  fullname: string;
  /** null solo en datos anteriores a que fuera obligatorio. */
  phone: string | null;
  email: string | null;
  address: string | null;
  notes: string | null;
}

export interface ClientsQuery extends PageQuery {
  /** Parte del nombre. Distingue los acentos. */
  name?: string;
  /** Exacto. */
  dni?: string;
}
