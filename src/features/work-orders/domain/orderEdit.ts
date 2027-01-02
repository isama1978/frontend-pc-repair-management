import type { SupportedLanguages } from '../../ui/uiSlice';
import { amountText, parseAmount } from '../../../utils/amount';
import type { Order, UpdateOrderRequest } from '../types';

const REQUIRED_TEXTS = ['equipmentType', 'brand'] as const;
const OPTIONAL_TEXTS = [
  'model',
  'serialNumber',
  'aestheticCondition',
  'technicalDiagnosis',
] as const;

type TextField = (typeof REQUIRED_TEXTS)[number] | (typeof OPTIONAL_TEXTS)[number];

/** Lo que se puede editar, como está escrito en el formulario. */
export type OrderEdit = Record<TextField | 'laborCost' | 'deliveryDate', string>;

/** La entrega prevista es un día: se toma tal cual, sin pasar por la hora local. */
const dayOf = (order: Order) => order.deliveryDate?.slice(0, 10) ?? '';

export const toOrderEdit = (order: Order, language: SupportedLanguages): OrderEdit => ({
  equipmentType: order.equipmentType,
  brand: order.brand,
  model: order.model ?? '',
  serialNumber: order.serialNumber ?? '',
  aestheticCondition: order.aestheticCondition ?? '',
  technicalDiagnosis: order.technicalDiagnosis ?? '',
  laborCost: amountText(order.laborCost, language),
  deliveryDate: dayOf(order),
});

/** Un campo de varios renglones cambia los saltos de línea sin que nadie lo edite. */
const clean = (text: string | null) => (text ?? '').replace(/\r\n/g, '\n').trim();

/** Solo lo que cambió. Vaciar un dato opcional envía null. */
export function orderChanges(order: Order, edit: OrderEdit): Omit<UpdateOrderRequest, 'notes'> {
  const changes: Omit<UpdateOrderRequest, 'notes'> = {};
  for (const field of REQUIRED_TEXTS) {
    const text = clean(edit[field]);
    if (text !== clean(order[field])) changes[field] = text;
  }
  for (const field of OPTIONAL_TEXTS) {
    const text = clean(edit[field]);
    if (text !== clean(order[field])) changes[field] = text || null;
  }
  const laborCost = parseAmount(edit.laborCost);
  if (laborCost !== order.laborCost) changes.laborCost = laborCost;
  if (edit.deliveryDate !== dayOf(order)) changes.deliveryDate = edit.deliveryDate || null;
  return changes;
}
