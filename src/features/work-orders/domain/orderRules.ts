import type { User } from '../../auth/types';
import type { NextStatus, Order, OrderStatus } from '../types';

/** Destinos válidos para `PATCH /orders/:id/status`. El primero es el paso habitual. */
export const NEXT_STATUSES: Record<OrderStatus, readonly NextStatus[]> = {
  RECIBIDO: ['DIAGNOSTICANDO'],
  DIAGNOSTICANDO: ['PRESUPUESTADO'],
  PRESUPUESTADO: ['REPARANDO', 'ESPERANDO_REPUESTO', 'DIAGNOSTICANDO'],
  ESPERANDO_REPUESTO: ['REPARANDO'],
  REPARANDO: ['TESTEANDO', 'ESPERANDO_REPUESTO'],
  TESTEANDO: ['LISTO', 'REPARANDO'],
  LISTO: ['REPARANDO'],
  ENTREGADO: [],
  CANCELADO: [],
};

export const ORDER_STATUSES = Object.keys(NEXT_STATUSES) as OrderStatus[];

const PARTS_STATUSES: readonly OrderStatus[] = [
  'DIAGNOSTICANDO',
  'PRESUPUESTADO',
  'ESPERANDO_REPUESTO',
  'REPARANDO',
  'TESTEANDO',
];

export const canChangeParts = (status: OrderStatus) => PARTS_STATUSES.includes(status);
export const canCancel = (status: OrderStatus) =>
  status === 'RECIBIDO' || PARTS_STATUSES.includes(status);
export const canDeliver = (status: OrderStatus) => status === 'LISTO';
export const canEdit = (status: OrderStatus) =>
  status !== 'ENTREGADO' && status !== 'CANCELADO';

/** Todavía no tiene precio: un 0 se leería como "gratis". */
export const isUnquoted = ({ status, totalAmount }: Pick<Order, 'status' | 'totalAmount'>) =>
  totalAmount === 0 && (status === 'RECIBIDO' || status === 'DIAGNOSTICANDO');

/** `equipmentType` es texto libre: solo se dibuja lo que se reconoce. */
export const isLaptop = (equipmentType: string) =>
  /laptop|notebook|netbook|ultrabook|macbook|port[aá]til/i.test(equipmentType);

/** Se combina con las condiciones anteriores. La API lo controla igual. */
export const canModifyOrder = (
  user: Pick<User, 'id' | 'role'> | null,
  order: Pick<Order, 'technician'>,
) => user !== null && (user.role === 'ADMIN' || order.technician?.id === user.id);
