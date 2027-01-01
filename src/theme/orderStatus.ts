import type { OrderStatus } from '../features/work-orders/types';

/** Cantidad de tramos del avance. Sus nombres están en los diccionarios. */
export const ORDER_STAGE_COUNT = 7;

interface StatusStyle {
  /** Etapas alcanzadas, de 0 a 7. */
  reached: number;
  /** Ruta del color en la paleta, para usar en `sx`. */
  color: 'brand.accent' | 'warning.main' | 'success.main' | 'text.secondary';
}

export const ORDER_STATUS_STYLE: Record<OrderStatus, StatusStyle> = {
  RECIBIDO: { reached: 1, color: 'brand.accent' },
  DIAGNOSTICANDO: { reached: 2, color: 'brand.accent' },
  PRESUPUESTADO: { reached: 3, color: 'brand.accent' },
  ESPERANDO_REPUESTO: { reached: 4, color: 'warning.main' },
  REPARANDO: { reached: 4, color: 'brand.accent' },
  TESTEANDO: { reached: 5, color: 'brand.accent' },
  LISTO: { reached: 6, color: 'success.main' },
  ENTREGADO: { reached: 7, color: 'text.secondary' },
  CANCELADO: { reached: 0, color: 'text.secondary' },
};
