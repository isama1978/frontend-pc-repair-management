import { expect, it } from 'vitest';
import { buildItem } from '../../../test/fixtures';
import { EMPTY_PART, partChanges, partSchema, toCreatePart, toPartFields } from './partFields';

const part = buildItem();
const fields = toPartFields(part, 'es');

it('envía solo lo que cambió, y nunca el stock', () => {
  expect(fields.unitPrice).toBe('35,5');
  expect(partChanges(part, { ...fields, unitPrice: '35.50', nameKey: ` ${part.nameKey} ` })).toEqual(
    {},
  );
  expect(partChanges(part, { ...fields, unitPrice: '40', minStockAlert: '0', stock: '99' })).toEqual({
    unitPrice: 40,
    minStockAlert: 0,
  });
});

it('convierte el alta a los tipos de la API', () => {
  expect(toCreatePart({ ...fields, sku: ' A-1 ', stock: '0' })).toEqual({
    nameKey: part.nameKey,
    sku: 'A-1',
    category: part.category,
    unitPrice: 35.5,
    stock: 0,
    minStockAlert: 2,
  });
});

it('rechaza lo que la API no guardaría', () => {
  const invalid = (changes: object) =>
    partSchema.safeParse({ ...fields, ...changes }).error?.issues.map(({ path }) => path[0]);
  expect(invalid({})).toBeUndefined();
  expect(invalid(EMPTY_PART)).toEqual(['nameKey', 'sku', 'category', 'unitPrice', 'stock']);
  expect(invalid({ stock: '1,5', minStockAlert: '-1', unitPrice: '10000000000' })).toEqual([
    'unitPrice',
    'stock',
    'minStockAlert',
  ]);
});
