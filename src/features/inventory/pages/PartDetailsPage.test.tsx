import { act, fireEvent, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';
import { buildItem, tech } from '../../../test/fixtures';
import { renderApp } from '../../../test/renderWithProviders';
import { api, apiFailure, server } from '../../../test/server';
import type { InventoryItem, StockMovement } from '../types';

const movement = (changes: Partial<StockMovement>): StockMovement => ({
  id: 'm1',
  partId: 'p1',
  type: 'INGRESO',
  quantity: 3,
  stockAfter: 5,
  reason: 'Compra a proveedor',
  user: { id: tech.id, fullName: tech.fullName },
  orderId: null,
  createdAt: '2026-12-31T15:00:00.000Z',
  ...changes,
});

let part: InventoryItem;
let movements: StockMovement[];
let queries: string[];

beforeEach(() => {
  part = buildItem({ id: 'p1', stock: 1, isLowStock: true });
  movements = [];
  queries = [];
  server.use(
    http.get(api('/inventory/movements'), ({ request }) => {
      const params = new URL(request.url).searchParams;
      queries.push(params.toString());
      const page = Number(params.get('page'));
      return HttpResponse.json({
        items: movements.slice((page - 1) * 20, page * 20),
        total: movements.length,
        page,
        limit: 20,
      });
    }),
    http.get(api('/inventory/:id'), ({ params }) =>
      params.id === part.id ? HttpResponse.json(part) : apiFailure(404, 'ITEM_NOT_FOUND'),
    ),
  );
});

const title = (name: string) => screen.findByRole('heading', { level: 1, name });

it('muestra los datos, con el aviso de stock', async () => {
  renderApp('/inventory/p1', tech);
  await title('Disco SSD 480 GB');
  expect(screen.getByText('Stock').nextSibling).toHaveTextContent('1Stock bajo');
  expect(screen.getByText('Precio').nextSibling).toHaveTextContent(/\$\s35,50/);
  expect(screen.getByText('Avisar desde').nextSibling).toHaveTextContent('2');
  expect(await screen.findByText('Todavía no tiene movimientos.')).toBeInTheDocument();
  expect(queries).toEqual(['partId=p1&page=1&limit=20']);
});

it('da a cada cantidad el signo de su tipo y enlaza a la orden', async () => {
  movements = [
    movement({ id: 'm5', type: 'USO_EN_ORDEN', orderId: 'o1', reason: null, quantity: 1, stockAfter: 4 }),
    movement({ id: 'm4', type: 'DEVOLUCION_DE_ORDEN', orderId: 'o1', quantity: 2 }),
    movement({ id: 'm3', type: 'EGRESO', reason: 'Se rompió', user: null }),
    movement({ id: 'm2' }),
    movement({ id: 'm1', type: 'STOCK_INICIAL', quantity: 0, stockAfter: 0, reason: null }),
  ];
  renderApp('/inventory/p1', tech);
  const list = await screen.findByRole('list', { name: 'Movimientos' });
  const rows = within(list).getAllByRole('listitem');
  expect(rows.map((row) => row.textContent)).toEqual([
    expect.stringMatching(/^Uso en una orden31 dic.*Lucía Técnica−1quedaron 4$/),
    expect.stringMatching(/^Devolución de una ordenCompra a proveedor.*\+2quedaron 5$/),
    expect.stringMatching(/^EgresoSe rompió.*Sin datos−3quedaron 5$/),
    expect.stringMatching(/^Ingreso.*\+3quedaron 5$/),
    expect.stringMatching(/^Stock inicial.*Técnica0quedaron 0$/),
  ]);
  expect(within(list).getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
    '/orders/o1',
    '/orders/o1',
  ]);
});

it('pagina los movimientos', async () => {
  movements = Array.from({ length: 21 }, (_, i) => movement({ id: `m${i}` }));
  const { router } = renderApp('/inventory/p1', tech);
  await screen.findByText('1 a 20 de 21');
  fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' }));
  expect(await screen.findByText('21 a 21 de 21')).toBeInTheDocument();
  await act(() => router.navigate('/inventory/p1?page=9'));
  fireEvent.click(await screen.findByRole('button', { name: 'Ir a la primera página' }));
  expect(await screen.findByText('1 a 20 de 21')).toBeInTheDocument();
});

it('identifica a un retirado', async () => {
  part = { ...part, isActive: false };
  renderApp('/inventory/p1', tech);
  expect(await screen.findByText(/Retirado del catálogo/)).toBeInTheDocument();
  expect(screen.queryByText('Stock bajo')).not.toBeInTheDocument();
});

it('avisa si no existe', async () => {
  renderApp('/inventory/otro', tech);
  await title('No encontrado');
  expect(screen.getByRole('link', { name: 'Ver el inventario' })).toHaveAttribute(
    'href',
    '/inventory',
  );
});
