import * as z from 'zod';
import { optionalDay } from '../../../components/Form/optionalDay';
import type { CreateOrderRequest } from '../types';
import { equipmentShape } from './equipment';

export const newOrderSchema = z.object({
  ...equipmentShape,
  reportedFailure: z.string().trim().min(1),
  deliveryDate: optionalDay,
  notes: z.string().trim(),
});

/** Como está escrito: los opcionales vacíos son `''`. */
export type NewOrderFields = z.infer<typeof newOrderSchema>;
export const NEW_ORDER_FIELDS = Object.keys(newOrderSchema.shape) as (keyof NewOrderFields)[];

export const EMPTY_ORDER: NewOrderFields = {
  equipmentType: '',
  brand: '',
  model: '',
  serialNumber: '',
  aestheticCondition: '',
  reportedFailure: '',
  deliveryDate: '',
  notes: '',
};

/** Los opcionales vacíos no se envían. La mano de obra se carga después, al diagnosticar. */
export function toCreateOrder(
  clientId: string,
  { equipmentType, brand, reportedFailure, ...optional }: NewOrderFields,
): CreateOrderRequest {
  const filled = Object.fromEntries(Object.entries(optional).filter(([, value]) => value !== ''));
  return { clientId, equipmentType, brand, reportedFailure, ...filled };
}
