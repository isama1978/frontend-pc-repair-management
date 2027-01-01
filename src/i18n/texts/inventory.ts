import type { StockMovementType } from '../../features/inventory/types';

const es = {
  movementTypes: {
    STOCK_INICIAL: 'Stock inicial',
    INGRESO: 'Ingreso',
    EGRESO: 'Egreso',
    USO_EN_ORDEN: 'Uso en una orden',
    DEVOLUCION_DE_ORDEN: 'Devolución de una orden',
  } satisfies Record<StockMovementType, string>,
};

const en: typeof es = {
  movementTypes: {
    STOCK_INICIAL: 'Initial stock',
    INGRESO: 'Stock in',
    EGRESO: 'Stock out',
    USO_EN_ORDEN: 'Used in an order',
    DEVOLUCION_DE_ORDEN: 'Returned from an order',
  },
};

export const inventory = { es, en };
