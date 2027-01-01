import type { IsoDate, PageQuery } from '../../../services/types';

export type OrderStatus =
  | 'RECIBIDO'
  | 'DIAGNOSTICANDO'
  | 'PRESUPUESTADO'
  | 'ESPERANDO_REPUESTO'
  | 'REPARANDO'
  | 'TESTEANDO'
  | 'LISTO'
  | 'ENTREGADO'
  | 'CANCELADO';

export interface Person {
  id: string;
  fullName: string | null;
}

export interface Order {
  id: string;
  /** El número que se muestra a las personas. */
  folio: number;
  status: OrderStatus;
  client: Person;
  technician: Person | null;
  equipmentType: string;
  brand: string;
  model: string | null;
  serialNumber: string | null;
  aestheticCondition: string | null;
  reportedFailure: string;
  technicalDiagnosis: string | null;
  laborCost: number;
  /** Mano de obra más repuestos. Lo calcula la API. */
  totalAmount: number;
  createdAt: IsoDate;
  updatedAt: IsoDate;
  /** Prevista. Es un día: se muestra en UTC. */
  deliveryDate: IsoDate | null;
  deliveredAt: IsoDate | null;
  cancellationReason: string | null;
}

export interface OrderPart {
  /** El que se usa para quitarlo de la orden. */
  id: string;
  /** Id del repuesto en el inventario. */
  partId: string;
  partName: string | null;
  quantity: number;
  /** Precio al momento de usarlo. */
  unitPrice: number;
  subtotal: number;
}

export interface OrderDetail extends Order {
  parts: OrderPart[];
}

/** Copia de la orden después de cada cambio. */
export interface OrderHistoryEntry {
  id: string;
  orderId: string;
  userId: string | null;
  /** null al abrir la orden. */
  previousStatus: OrderStatus | null;
  /** Igual al anterior si no cambió el estado. */
  newStatus: OrderStatus;
  notes: string | null;
  serialNumber: string | null;
  aestheticCondition: string | null;
  reportedFailure: string | null;
  technicalDiagnosis: string | null;
  laborCost: number | null;
  totalAmount: number | null;
  createdAt: IsoDate;
}

export interface OrdersQuery extends PageQuery {
  status?: OrderStatus;
  /** Un id, o 'me' para las propias. */
  technicianId?: string;
  dni?: string;
  serialNumber?: string;
  from?: string;
  to?: string;
  sort?: 'asc' | 'desc';
}

export interface CreateOrderRequest {
  clientId: string;
  equipmentType: string;
  brand: string;
  reportedFailure: string;
  model?: string;
  serialNumber?: string;
  aestheticCondition?: string;
  laborCost?: number;
  deliveryDate?: string;
  notes?: string;
}

/** null borra los campos que lo admiten. */
export interface UpdateOrderRequest {
  notes: string;
  equipmentType?: string;
  brand?: string;
  model?: string | null;
  serialNumber?: string | null;
  aestheticCondition?: string | null;
  technicalDiagnosis?: string | null;
  laborCost?: number;
  deliveryDate?: string | null;
}

/** Entregar y cancelar tienen su propia operación. */
export type NextStatus = Exclude<OrderStatus, 'ENTREGADO' | 'CANCELADO'>;

export interface ChangeStatusRequest {
  status: NextStatus;
  notes: string;
}

export interface CancelOrderRequest {
  reason: string;
}

export interface DeliverOrderRequest {
  notes?: string;
}

export interface AddPartRequest {
  partId: string;
  quantity: number;
}
