import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';
import { admin, buildItem, tech } from '../../../test/fixtures';
import { renderApp } from '../../../test/renderWithProviders';
import { api, server } from '../../../test/server';
import type { InventoryItem } from '../types';

const ssd = buildItem();
const ram = buildItem({ id: 'i2', sku: 'RAM-8', nameKey: 'Memoria 8 GB', stock: 2, isLowStock: true });
const fan = buildItem({ id: 'i3', sku: 'FAN-1', nameKey: 'Ventilador', category: null, stock: 0, isLowStock: true });
const old = buildItem({ id: 'i4', sku: 'IDE-1', nameKey: 'Cable IDE', stock: 0, isLowStock: true, isActive: false });

let items: InventoryItem[];
let queries: string[];

/** Como la API. */
beforeEach(() => {
  items = [ssd, ram, fan, old];
  queries = [];
  server.use(
    http.get(api('/inventory'), ({ request }) => {
      const params = new URL(request.url).searchParams;
      queries.push(params.toString());
      const text = (params.get('search') ?? '').toLowerCase();
      const page = Number(params.get('page'));
      const found = items.filter(
        (item) =>
          `${item.sku} ${item.nameKey}`.toLowerCase().includes(text) &&
          (item.isActive || params.get('includeInactive') === 'true') &&
          (item.isLowStock || params.get('lowStock') !== 'true'),
      );
      return HttpResponse.json({
        items: found.slice((page - 1) * 20, page * 20),
        total: found.length,
        page,
        limit: 20,
      });
    }),
  );
});

const rows = () => screen.queryAllByRole('listitem').map((row) => row.textContent);
const check = (name: string) => fireEvent.click(screen.getByRole('checkbox', { name }));

it('muestra stock y precio, y dice con texto cuál falta', async () => {
  renderApp('/inventory', tech);
  await waitFor(() => expect(rows()).toHaveLength(3));
  expect(rows()).toEqual([
    expect.stringMatching(/^Disco SSD 480 GBSSD-480 · Almacenamiento\$\s35,505 en stock$/),
    expect.stringMatching(/2 en stockStock bajo$/),
    expect.stringMatching(/^VentiladorFAN-1\$.*0 en stockAgotado$/),
  ]);
  expect(queries).toEqual(['page=1&limit=20']);
  // Los retirados son cosa de los administradores.
  expect(screen.queryByRole('checkbox', { name: 'Incluir retirados' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Abrir el menú' }));
  expect(await screen.findByRole('link', { name: 'Inventario' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

it('un técnico no ve los retirados aunque lo escriba en la dirección', async () => {
  renderApp('/inventory?retired=1', tech);
  await waitFor(() => expect(rows()).toHaveLength(3));
  expect(queries).toEqual(['page=1&limit=20']);
});

it('combina la búsqueda con el stock bajo, y "atrás" los recupera', async () => {
  const { router } = renderApp('/inventory', tech);
  await waitFor(() => expect(rows()).toHaveLength(3));
  check('Solo stock bajo');
  await waitFor(() => expect(rows()).toHaveLength(2));
  fireEvent.change(screen.getByRole('textbox', { name: 'Nombre o SKU' }), {
    target: { value: ' ram ' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));
  await waitFor(() => expect(rows()).toHaveLength(1));
  expect(router.state.location.search).toBe('?lowStock=1&search=ram');

  await act(() => router.navigate(-1));
  await waitFor(() => expect(rows()).toHaveLength(2));
  check('Solo stock bajo');
  await waitFor(() => expect(rows()).toHaveLength(3));
});

it('un administrador puede incluir los retirados, identificados', async () => {
  renderApp('/inventory', admin);
  await waitFor(() => expect(rows()).toHaveLength(3));
  check('Incluir retirados');
  await waitFor(() => expect(rows()).toHaveLength(4));
  expect(rows()[3]).toMatch(/Cable IDE.*Retirado$/);
  expect(rows()[3]).not.toContain('Agotado');
});

it('explica cada lista vacía', async () => {
  const { router } = renderApp('/inventory?page=3', tech);
  fireEvent.click(await screen.findByRole('button', { name: 'Ir a la primera página' }));
  await waitFor(() => expect(rows()).toHaveLength(3));
  await act(() => router.navigate('/inventory?search=zzz'));
  expect(await screen.findByText('Ningún repuesto coincide.')).toBeInTheDocument();
  items = [ssd];
  await act(() => router.navigate('/inventory?lowStock=1'));
  expect(await screen.findByText('Ningún repuesto tiene stock bajo.')).toBeInTheDocument();
  items = [];
  await act(() => router.navigate('/inventory'));
  expect(await screen.findByText('Todavía no hay repuestos.')).toBeInTheDocument();
});
