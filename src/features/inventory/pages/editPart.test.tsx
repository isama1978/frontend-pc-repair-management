import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { admin, buildItem, tech } from '../../../test/fixtures';
import { renderApp } from '../../../test/renderWithProviders';
import { api, apiFailure, server } from '../../../test/server';
import type { InventoryItem } from '../types';

let part: InventoryItem;
let sent: unknown[];
let taken: boolean;

beforeEach(() => {
  part = buildItem({ id: 'p1' });
  sent = [];
  taken = false;
  const save = async ({ request }: { request: Request }) => {
    const data = (await request.json()) as Partial<InventoryItem>;
    sent.push(data);
    if (taken) return apiFailure(409, 'SKU_ALREADY_EXISTS', 'El SKU ya existe.');
    part = { ...part, ...data };
    return HttpResponse.json(part);
  };
  const empty = { items: [], total: 0, page: 1, limit: 20 };
  server.use(
    http.get(api('/inventory/movements'), () => HttpResponse.json(empty)),
    http.get(api('/inventory/:id'), () => HttpResponse.json(part)),
    http.get(api('/inventory'), () => HttpResponse.json(empty)),
    http.post(api('/inventory'), save),
    http.patch(api('/inventory/:id'), save),
  );
});

const title = (name: string) => screen.findByRole('heading', { level: 1, name });
const write = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('alta', () => {
  it('pide los datos y el stock inicial, y abre la ficha', async () => {
    const { router } = renderApp('/inventory', admin);
    fireEvent.click(screen.getByRole('link', { name: 'Nuevo repuesto' }));
    press('Crear repuesto');
    expect(await screen.findAllByText('Es obligatorio.')).toHaveLength(3);
    expect(screen.getByText(/Ingresá 0 o más, sin puntos/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Stock inicial/)).toBeInvalid();
    expect(screen.getByLabelText(/Nombre/)).toHaveFocus();

    write(/Nombre/, 'Memoria 8 GB');
    write(/SKU/, ' RAM-8 ');
    write(/Categoría/, 'Memorias');
    write(/Precio/, '1250,5');
    write(/Stock inicial/, '10');
    press('Crear repuesto');
    await title('Memoria 8 GB');
    expect(sent).toEqual([
      {
        nameKey: 'Memoria 8 GB',
        sku: 'RAM-8',
        category: 'Memorias',
        unitPrice: 1250.5,
        stock: 10,
        minStockAlert: 2,
      },
    ]);
    expect(screen.getByText('Repuesto creado.')).toBeInTheDocument();
    await act(() => router.navigate(-1));
    await title('Inventario');
  });
});

describe('edición', () => {
  it('no edita el stock y aclara qué pasa con el precio', async () => {
    renderApp('/inventory/p1', admin);
    fireEvent.click(await screen.findByRole('button', { name: 'Editar datos' }));
    expect(screen.queryByLabelText(/Stock inicial/)).not.toBeInTheDocument();
    expect(screen.getByText(/Hay 5 en stock/)).toBeInTheDocument();
    expect(screen.getByText(/órdenes que ya lo usaron conservan/)).toBeInTheDocument();

    write(/Precio/, '40');
    press('Guardar cambios');
    const heading = await title(part.nameKey);
    await waitFor(() => expect(heading).toHaveFocus());
    expect(sent).toEqual([{ unitPrice: 40 }]);
    expect(screen.getByText(/\$\s40/)).toBeInTheDocument();
    expect(screen.getByText('Cambios guardados.')).toBeInTheDocument();
  });

  it('si el SKU existe, aclara que puede ser de un retirado', async () => {
    taken = true;
    renderApp('/inventory/p1?edit=1', admin);
    await title('Editar datos');
    write(/SKU/, 'OTRO');
    press('Guardar cambios');
    expect(
      await screen.findByText('El SKU ya existe. Puede ser de un repuesto retirado.'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/SKU/)).toBeInvalid();
  });

  it('sin cambios no envía nada', async () => {
    renderApp('/inventory/p1?edit=1', admin);
    await title('Editar datos');
    press('Guardar cambios');
    await title(part.nameKey);
    expect(sent).toEqual([]);
  });
});

it('un técnico no crea ni edita, aunque escriba la dirección', async () => {
  const { router } = renderApp('/inventory/p1?edit=1', tech);
  await title(part.nameKey);
  expect(screen.queryByRole('button', { name: 'Editar datos' })).not.toBeInTheDocument();
  await act(() => router.navigate('/inventory'));
  await screen.findByText('Todavía no hay repuestos.');
  expect(screen.queryByRole('link', { name: /repuesto/ })).not.toBeInTheDocument();
  await act(() => router.navigate('/inventory/new'));
  await title('No tenés permiso');
});
