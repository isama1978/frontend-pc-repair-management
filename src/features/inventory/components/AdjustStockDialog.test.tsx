import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';
import { admin, buildItem, tech } from '../../../test/fixtures';
import { renderApp } from '../../../test/renderWithProviders';
import { api, apiFailure, server } from '../../../test/server';
import type { InventoryItem } from '../types';

let part: InventoryItem;
let sent: unknown[];
let fail: (() => Response) | undefined;

beforeEach(() => {
  part = buildItem({ id: 'p1', stock: 5 });
  sent = [];
  fail = undefined;
  server.use(
    http.get(api('/inventory/movements'), () =>
      HttpResponse.json({ items: [], total: 0, page: 1, limit: 20 }),
    ),
    http.get(api('/inventory/:id'), () => HttpResponse.json(part)),
    http.patch(api('/inventory/:id/:kind'), async ({ request, params }) => {
      const data = (await request.json()) as { quantity: number };
      sent.push([params.kind, data]);
      if (fail) return fail();
      const change = params.kind === 'increase' ? data.quantity : -data.quantity;
      part = { ...part, stock: part.stock + change };
      return HttpResponse.json(part);
    }),
  );
});

const open = async (name: string) => {
  renderApp('/inventory/p1', admin);
  fireEvent.click(await screen.findByRole('button', { name }));
  return screen.findByRole('dialog', { name });
};
const write = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const confirm = (dialog: HTMLElement, name: string) =>
  fireEvent.click(within(dialog).getByRole('button', { name }));

it('ingresa stock: muestra cuánto quedará y lo registra una sola vez', async () => {
  const dialog = await open('Ingresar stock');
  expect(screen.getByLabelText(/Cantidad/)).toHaveFocus();
  write(/Cantidad/, '1,5');
  write(/Motivo/, ' abc ');
  confirm(dialog, 'Ingresar stock');
  expect(await screen.findByText('Ingresá un número entero, 1 o más.')).toBeInTheDocument();
  expect(screen.getByText('Escribí al menos 5 caracteres.')).toBeInTheDocument();
  expect(screen.queryByText(/Quedarán/)).not.toBeInTheDocument();

  write(/Cantidad/, '3');
  write(/Motivo/, 'Compra a proveedor ');
  expect(screen.getByText('Quedarán 8 en stock.')).toBeInTheDocument();
  confirm(dialog, 'Ingresar stock');
  confirm(dialog, 'Ingresar stock');
  await waitFor(() => expect(dialog).not.toBeInTheDocument());
  expect(sent).toEqual([['increase', { quantity: 3, reason: 'Compra a proveedor' }]]);
  expect(screen.getByText('Stock ajustado: quedaron 8.')).toBeInTheDocument();
  await waitFor(() => expect(screen.getByText('Stock').nextSibling).toHaveTextContent('8'));
});

it('no descuenta más de lo que hay', async () => {
  const dialog = await open('Descontar stock');
  write(/Motivo/, 'Se rompió');
  write(/Cantidad/, '6');
  confirm(dialog, 'Descontar stock');
  expect(await screen.findByText('Ingresá un número entero, de 1 a 5.')).toBeInTheDocument();
  write(/Cantidad/, '5');
  expect(screen.getByText('Quedarán 0 en stock.')).toBeInTheDocument();
  confirm(dialog, 'Descontar stock');
  await waitFor(() => expect(dialog).not.toBeInTheDocument());
  expect(sent).toEqual([['decrease', { quantity: 5, reason: 'Se rompió' }]]);
  expect(await screen.findByText('Agotado')).toBeInTheDocument();
});

it('si otra persona lo usó antes, lo marca en la cantidad y actualiza el stock', async () => {
  const dialog = await open('Descontar stock');
  write(/Motivo/, 'Se rompió');
  write(/Cantidad/, '4');
  part = { ...part, stock: 2 };
  fail = () => apiFailure(400, 'INSUFFICIENT_STOCK', 'Stock insuficiente');
  confirm(dialog, 'Descontar stock');
  expect(await screen.findByText('Stock insuficiente')).toBeInTheDocument();
  expect(screen.getByLabelText(/Cantidad/)).toBeInvalid();
  expect(await within(dialog).findByText(/2 en stock/)).toBeInTheDocument();
});

it('si lo retiraron mientras tanto, lo avisa y deja de ofrecerlo', async () => {
  const dialog = await open('Ingresar stock');
  write(/Motivo/, 'Compra a proveedor');
  write(/Cantidad/, '4');
  part = { ...part, isActive: false };
  fail = () => apiFailure(400, 'ITEM_INACTIVE', 'El repuesto está retirado');
  confirm(dialog, 'Ingresar stock');
  expect(await screen.findByText(/El repuesto está retirado/)).toBeInTheDocument();
  await waitFor(() =>
    expect(within(dialog).getByRole('button', { name: 'Ingresar stock' })).toBeDisabled(),
  );
  confirm(dialog, 'Volver');
  await waitFor(() => expect(dialog).not.toBeInTheDocument());
  expect(screen.queryByRole('button', { name: /stock/ })).not.toBeInTheDocument();
  await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus());
});

it('un técnico no ajusta el stock', async () => {
  renderApp('/inventory/p1', tech);
  await screen.findByRole('heading', { level: 1, name: part.nameKey });
  expect(screen.queryByRole('button', { name: /stock/ })).not.toBeInTheDocument();
});
