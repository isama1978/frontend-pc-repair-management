import type { StockMovementType } from '../../features/inventory/types';

const es = {
  movementTypes: {
    STOCK_INICIAL: 'Stock inicial',
    INGRESO: 'Ingreso',
    EGRESO: 'Egreso',
    USO_EN_ORDEN: 'Uso en una orden',
    DEVOLUCION_DE_ORDEN: 'Devolución de una orden',
  } satisfies Record<StockMovementType, string>,
  part: 'Repuesto',
  searchHelp: 'Buscá por nombre o SKU.',
  moreMatches: 'Hay más repuestos: escribí parte del nombre o del SKU.',
  noMatches: 'Ningún repuesto coincide.',
  inStock: (stock: number) => `${stock} en stock`,
  outOfStock: 'Agotado',
  clearPart: 'Quitar la selección',
  openParts: 'Ver repuestos',
  closeParts: 'Cerrar la lista',
};

const en: typeof es = {
  movementTypes: {
    STOCK_INICIAL: 'Initial stock',
    INGRESO: 'Stock in',
    EGRESO: 'Stock out',
    USO_EN_ORDEN: 'Used in an order',
    DEVOLUCION_DE_ORDEN: 'Returned from an order',
  },
  part: 'Part',
  searchHelp: 'Search by name or SKU.',
  moreMatches: 'There are more parts: type some of the name or SKU.',
  noMatches: 'No parts match.',
  inStock: (stock) => `${stock} in stock`,
  outOfStock: 'Out of stock',
  clearPart: 'Clear the selection',
  openParts: 'Show parts',
  closeParts: 'Close the list',
};

export const inventory = { es, en };
