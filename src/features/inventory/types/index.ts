/** Suman stock: inicial, ingreso y devolución. Restan: egreso y uso. */
export type StockMovementType =
  | 'STOCK_INICIAL'
  | 'INGRESO'
  | 'EGRESO'
  | 'USO_EN_ORDEN'
  | 'DEVOLUCION_DE_ORDEN';
