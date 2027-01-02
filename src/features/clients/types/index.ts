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

/** La API rechaza `''` en el correo: un opcional sin dato no se envía. */
export interface CreateClientRequest {
  fullname: string;
  phone: string;
  dni: string;
  email?: string;
  address?: string;
  notes?: string;
}

/** Solo lo que cambia. null borra un dato opcional. */
export type UpdateClientRequest = Partial<
  Pick<CreateClientRequest, 'fullname' | 'phone' | 'dni'> &
    Pick<Client, 'email' | 'address' | 'notes'>
>;

/** Una página de la búsqueda por nombre o DNI. Sin texto, todos. */
export interface ClientSearchQuery extends Required<PageQuery> {
  search: string;
}

export interface ClientsQuery extends PageQuery {
  /** Parte del nombre. Distingue los acentos. */
  name?: string;
  /** Exacto. */
  dni?: string;
}
