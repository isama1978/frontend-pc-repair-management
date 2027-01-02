import type { StockMovement, StockMovementType } from '../types';

const SUBTRACTS: Record<StockMovementType, boolean> = {
  STOCK_INICIAL: false,
  INGRESO: false,
  DEVOLUCION_DE_ORDEN: false,
  EGRESO: true,
  USO_EN_ORDEN: true,
};

/** La API envía la cantidad sin signo: lo da el tipo. */
export function signedQuantity({ type, quantity }: StockMovement): string {
  if (quantity === 0) return '0';
  return `${SUBTRACTS[type] ? '−' : '+'}${quantity}`;
}
