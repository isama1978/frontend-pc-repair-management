import type { IsoDate, PageQuery } from '../../../services/types';

export interface InventoryItem {
  id: string;
  sku: string;
  /** Nombre visible. */
  nameKey: string;
  category: string | null;
  stock: number;
  unitPrice: number;
  minStockAlert: number;
  /** `stock <= minStockAlert`. */
  isLowStock: boolean;
  /** false: retirado del catálogo. */
  isActive: boolean;
  updatedAt: IsoDate;
}

export interface CreateInventoryItemRequest {
  nameKey: string;
  sku: string;
  category: string;
  unitPrice: number;
  stock: number;
  minStockAlert?: number;
}

/** Solo lo que cambia. */
export type UpdateInventoryItemRequest = Partial<Omit<CreateInventoryItemRequest, 'stock'>>;

/** Ingreso o egreso manual. */
export type StockAdjustment = 'increase' | 'decrease';

export interface AdjustStockRequest {
  /** Entera, 1 o más. */
  quantity: number;
  /** De 5 a 500 caracteres. */
  reason: string;
}

export interface InventoryQuery extends PageQuery {
  /** Parte del SKU o del nombre. */
  search?: string;
  lowStock?: boolean;
  includeInactive?: boolean;
}

/** Suman stock: inicial, ingreso y devolución. Restan: egreso y uso. */
export type StockMovementType =
  | 'STOCK_INICIAL'
  | 'INGRESO'
  | 'EGRESO'
  | 'USO_EN_ORDEN'
  | 'DEVOLUCION_DE_ORDEN';

export interface StockMovement {
  id: string;
  partId: string;
  type: StockMovementType;
  /** Sin signo: lo da el tipo. */
  quantity: number;
  stockAfter: number;
  reason: string | null;
  user: { id: string; fullName: string } | null;
  orderId: string | null;
  createdAt: IsoDate;
}

export interface MovementsQuery extends PageQuery {
  partId?: string;
}
