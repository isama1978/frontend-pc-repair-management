import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';
import type { InventoryItem } from '../../inventory/types';
import { buildItem, buildOrder, tech } from '../../../test/fixtures';
import { renderApp } from '../../../test/renderWithProviders';
import { api, apiFailure, server } from '../../../test/server';

const order = buildOrder();
const orderPath = `/orders/${order.id}`;
const soldOut = buildItem({ id: 'agotado', sku: 'SSD-960', nameKey: 'Disco SSD 960 GB', stock: 0 });

let stock: InventoryItem[];
let searches: (string | null)[];
let sent: unknown[];

beforeEach(() => {
  stock = [buildItem(), soldOut];
  searches = [];
  sent = [];
  server.use(
    http.get(api(orderPath), () => HttpResponse.json(order)),
    http.get(api(`${orderPath}/history`), () => HttpResponse.json([])),
    http.get(api('/inventory'), ({ request }) => {
      searches.push(new URL(request.url).searchParams.get('search'));
      return HttpResponse.json({ items: stock, total: stock.length, page: 1, limit: 20 });
    }),
    http.get(api('/inventory/:id'), ({ params }) => {
      const item = stock.find(({ id }) => id === params.id);
      return item ? HttpResponse.json(item) : apiFailure(404, 'ITEM_NOT_FOUND');
    }),
  );
});

const answer = (respond: () => Response) =>
  server.use(
    http.post(api(`${orderPath}/parts`), async ({ request }) => {
      sent.push(await request.json());
      return respond();
    }),
  );

async function openDialog() {
  renderApp(orderPath, tech);
  fireEvent.click(await screen.findByRole('button', { name: 'Agregar repuesto' }));
  return within(screen.getByRole('dialog', { name: 'Agregar repuesto' }));
}

const search = () => screen.getByRole('combobox', { name: /Repuesto/ });
const type = (text: string) => fireEvent.change(search(), { target: { value: text } });
const setQuantity = (value: string) =>
  fireEvent.change(screen.getByLabelText(/Cantidad/), { target: { value } });
const confirm = () =>
  fireEvent.click(
    within(screen.getByRole('dialog')).getByRole('button', { name: 'Agregar repuesto' }),
  );

async function choose(name: RegExp) {
  type('ssd');
  fireEvent.click(await screen.findByRole('option', { name }));
}

it('busca con una espera breve y no deja elegir los agotados', async () => {
  await openDialog();
  type('s');
  type('ss');
  type('ssd');
  const option = await screen.findByRole('option', { name: /480 GB/ });
  expect(option).toHaveTextContent(/SSD-480 · \$\s35,50 · 5 en stock/);
  const disabled = screen.getByRole('option', { name: /960 GB/ });
  expect(disabled).toHaveTextContent('Agotado');
  expect(disabled).toHaveAttribute('aria-disabled', 'true');
  await waitFor(() => expect(searches).toEqual([null, 'ssd']));
});

it('muestra el subtotal, agrega el repuesto y actualiza la orden', async () => {
  answer(() => HttpResponse.json(buildOrder({ totalAmount: 201 }), { status: 201 }));
  const dialog = await openDialog();
  expect(dialog.getByText(/aunque el presupuesto no esté aprobado/)).toBeInTheDocument();
  await choose(/480 GB/);
  setQuantity('2');
  expect(dialog.getByText(/Subtotal: \$\s71$/)).toBeInTheDocument();
  confirm();
  expect(await screen.findByText(/^\$\s201$/)).toBeInTheDocument();
  expect(sent).toEqual([{ partId: buildItem().id, quantity: 2 }]);
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
});

it('no envía nada sin un repuesto elegido o con una cantidad fuera del stock', async () => {
  answer(() => HttpResponse.json(order));
  const dialog = await openDialog();
  confirm();
  expect(dialog.getByText('Elegí un repuesto de la lista.')).toBeInTheDocument();
  await choose(/480 GB/);
  for (const value of ['6', '0', '1,5', '']) {
    setQuantity(value);
    confirm();
    expect(dialog.getByText('Ingresá un número entero, de 1 a 5.')).toBeInTheDocument();
  }
  // Si se vuelve a escribir, lo elegido antes ya no vale.
  setQuantity('1');
  type('otra cosa');
  confirm();
  expect(dialog.getByText('Elegí un repuesto de la lista.')).toBeInTheDocument();
  expect(sent).toEqual([]);
});

it('avisa si el repuesto ya está en la orden', async () => {
  stock = [buildItem({ id: order.parts[0].partId, nameKey: 'Batería Dell' })];
  const dialog = await openDialog();
  await choose(/Batería Dell/);
  expect(dialog.getByText(/Se va a agregar otro renglón/)).toBeInTheDocument();
});

it('si no alcanza el stock, lo dice en la cantidad y muestra el actual', async () => {
  const dialog = await openDialog();
  await choose(/480 GB/);
  setQuantity('4');
  answer(() => {
    stock = [buildItem({ stock: 3 })];
    return apiFailure(400, 'INSUFFICIENT_STOCK');
  });
  confirm();
  await waitFor(() => expect(dialog.getByLabelText(/Cantidad/)).toBeInvalid());
  setQuantity('3');
  expect(await dialog.findByText('Disponibles: 3')).toBeInTheDocument();
});

it('si lo retiraron del catálogo, hay que elegir otro de una lista actualizada', async () => {
  const dialog = await openDialog();
  await choose(/480 GB/);
  answer(() => {
    stock = [buildItem({ id: 'nuevo', nameKey: 'Disco SSD 500 GB' })];
    return apiFailure(400, 'ITEM_INACTIVE');
  });
  confirm();
  await waitFor(() => expect(search()).toBeInvalid());
  expect(search()).toHaveValue('');
  expect(dialog.queryByText(/Disponibles/)).not.toBeInTheDocument();
  await choose(/500 GB/);
  expect(search()).toBeValid();
});

it('si la orden ya no admite repuestos, avisa y se actualiza', async () => {
  await openDialog();
  await choose(/480 GB/);
  answer(() => {
    server.use(
      http.get(api(orderPath), () => HttpResponse.json(buildOrder({ status: 'LISTO' }))),
    );
    return apiFailure(400, 'CANNOT_CHANGE_PARTS_IN_STATUS');
  });
  confirm();
  expect(await screen.findByText(/Otra persona cambió la orden/)).toBeInTheDocument();
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Agregar repuesto' })).not.toBeInTheDocument(),
  );
});

it('si falla la búsqueda, lo dice en la lista', async () => {
  server.use(http.get(api('/inventory'), () => apiFailure(500, 'INTERNAL_SERVER_ERROR')));
  await openDialog();
  type('ssd');
  await waitFor(() => expect(screen.queryByText('Cargando…')).not.toBeInTheDocument());
  expect(screen.queryByText('Ningún repuesto coincide.')).not.toBeInTheDocument();
});
