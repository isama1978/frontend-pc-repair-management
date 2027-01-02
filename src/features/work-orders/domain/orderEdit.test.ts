import { expect, it } from 'vitest';
import { buildOrder } from '../../../test/fixtures';
import { orderChanges, toOrderEdit } from './orderEdit';

const order = buildOrder({
  laborCost: 60.5,
  technicalDiagnosis: 'Batería agotada\r\nDisipador sucio ',
  deliveryDate: '2027-01-15T00:00:00.000Z',
});
const edit = toOrderEdit(order, 'es');

it('sin editar nada no hay cambios', () => {
  expect(edit).toMatchObject({ laborCost: '60,5', deliveryDate: '2027-01-15' });
  expect(orderChanges(order, edit)).toEqual({});
});

it('lo que se ve igual no cuenta como cambio', () => {
  const same = {
    ...edit,
    brand: ' Dell ',
    laborCost: '60.50',
    technicalDiagnosis: 'Batería agotada\nDisipador sucio',
  };
  expect(orderChanges(order, same)).toEqual({});
});

it('incluye solo lo que cambió, y null si se vació un dato opcional', () => {
  expect(
    orderChanges(order, { ...edit, model: ' 5430 ', serialNumber: ' ', laborCost: '0' }),
  ).toEqual({ model: '5430', serialNumber: null, laborCost: 0 });
  expect(orderChanges(order, { ...edit, deliveryDate: '' })).toEqual({ deliveryDate: null });
  expect(orderChanges(order, { ...edit, deliveryDate: '2027-01-20' })).toEqual({
    deliveryDate: '2027-01-20',
  });
});
