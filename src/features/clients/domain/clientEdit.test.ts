import { expect, it } from 'vitest';
import { buildClient } from '../../../test/fixtures';
import { clientChanges, toClientEdit } from './clientEdit';

const client = buildClient({ email: 'clara@example.com', notes: 'Uno\r\nDos ' });
const edit = toClientEdit(client);

it('lo que se ve igual no cuenta como cambio', () => {
  expect(clientChanges(client, edit)).toEqual({});
  expect(clientChanges(client, { ...edit, fullname: ' Clara Gómez ', notes: 'Uno\nDos' })).toEqual(
    {},
  );
});

it('incluye solo lo que cambió, y null si se vació un dato opcional', () => {
  expect(clientChanges(client, { ...edit, phone: '11', email: '', notes: ' ' })).toEqual({
    phone: '11',
    email: null,
    notes: null,
  });
});
