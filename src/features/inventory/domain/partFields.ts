import * as z from 'zod';
import type { SupportedLanguages } from '../../ui/uiSlice';
import { amountText, parseAmount, parseCount } from '../../../utils/amount';
import type {
  CreateInventoryItemRequest,
  InventoryItem,
  UpdateInventoryItemRequest,
} from '../types';

/** Largos máximos de la API. */
export const PART_MAX = { nameKey: 100, sku: 50, category: 50 };
/** La base guarda hasta 10 cifras enteras. */
const PRICE_LIMIT = 1e10;

const text = (max: number) => z.string().trim().min(1).max(max);
const count = z.string().refine((value) => parseCount(value) !== undefined);

export const partSchema = z.object({
  nameKey: text(PART_MAX.nameKey),
  sku: text(PART_MAX.sku),
  category: text(PART_MAX.category),
  unitPrice: z.string().refine((value) => (parseAmount(value) ?? PRICE_LIMIT) < PRICE_LIMIT),
  /** Solo en el alta: después cambia con ingresos, egresos y órdenes. */
  stock: count,
  minStockAlert: count,
});

/** Como está escrito en el formulario. */
export type PartFields = z.infer<typeof partSchema>;
export const PART_FIELDS = Object.keys(partSchema.shape) as (keyof PartFields)[];

/** El stock mínimo es el que usa la API si no se indica. */
export const EMPTY_PART: PartFields = {
  nameKey: '',
  sku: '',
  category: '',
  unitPrice: '',
  stock: '',
  minStockAlert: '2',
};

export const toPartFields = (part: InventoryItem, language: SupportedLanguages): PartFields => ({
  nameKey: part.nameKey,
  sku: part.sku,
  category: part.category ?? '',
  unitPrice: amountText(part.unitPrice, language),
  stock: String(part.stock),
  minStockAlert: String(part.minStockAlert),
});

/** Con los campos ya validados por `partSchema`. */
export const toCreatePart = (fields: PartFields): CreateInventoryItemRequest => ({
  nameKey: fields.nameKey.trim(),
  sku: fields.sku.trim(),
  category: fields.category.trim(),
  unitPrice: parseAmount(fields.unitPrice)!,
  stock: parseCount(fields.stock)!,
  minStockAlert: parseCount(fields.minStockAlert)!,
});

/** Solo lo que cambió. El stock no se edita. */
export function partChanges(part: InventoryItem, fields: PartFields): UpdateInventoryItemRequest {
  const { nameKey, sku, category, unitPrice, minStockAlert } = toCreatePart(fields);
  return {
    ...(nameKey !== part.nameKey && { nameKey }),
    ...(sku !== part.sku && { sku }),
    ...(category !== part.category && { category }),
    ...(unitPrice !== part.unitPrice && { unitPrice }),
    ...(minStockAlert !== part.minStockAlert && { minStockAlert }),
  };
}
