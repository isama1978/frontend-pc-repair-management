import type { Client, UpdateClientRequest } from '../types';

const REQUIRED_TEXTS = ['fullname', 'dni', 'phone'] as const;
const OPTIONAL_TEXTS = ['email', 'address', 'notes'] as const;

/** Lo que se puede editar, como está escrito en el formulario. */
export type ClientEdit = Record<
  (typeof REQUIRED_TEXTS)[number] | (typeof OPTIONAL_TEXTS)[number],
  string
>;

export const toClientEdit = (client: Client): ClientEdit => ({
  fullname: client.fullname,
  dni: client.dni,
  phone: client.phone ?? '',
  email: client.email ?? '',
  address: client.address ?? '',
  notes: client.notes ?? '',
});

/** Un campo de varios renglones cambia los saltos de línea sin que nadie lo edite. */
const clean = (text: string | null) => (text ?? '').replace(/\r\n/g, '\n').trim();

/** Solo lo que cambió. Vaciar un dato opcional envía null. */
export function clientChanges(client: Client, edit: ClientEdit): UpdateClientRequest {
  const changes: UpdateClientRequest = {};
  for (const field of REQUIRED_TEXTS) {
    const text = clean(edit[field]);
    if (text !== clean(client[field])) changes[field] = text;
  }
  for (const field of OPTIONAL_TEXTS) {
    const text = clean(edit[field]);
    if (text !== clean(client[field])) changes[field] = text || null;
  }
  return changes;
}
