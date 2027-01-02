import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';
import { admin, buildItem, tech } from '../../../test/fixtures';
import { renderApp } from '../../../test/renderWithProviders';
import { api, apiFailure, server } from '../../../test/server';
import type { InventoryItem } from '../types';

let part: InventoryItem;
let calls: string[];
let fails: boolean;

beforeEach(() => {
  part = buildItem({ id: 'p1', stock: 5 });
  calls = [];
  fails = false;
  server.use(
    http.get(api('/inventory/movements'), () =>
      HttpResponse.json({ items: [], total: 0, page: 1, limit: 20 }),
    ),
    http.get(api('/inventory/:id'), () => HttpResponse.json(part)),
    http.patch(api('/inventory/:id/:action'), ({ params }) => {
      calls.push(String(params.action));
      if (fails) return apiFailure(500, 'INTERNAL_SERVER_ERROR', 'Algo falló');
      part = { ...part, isActive: params.action === 'activate' };
      return HttpResponse.json(part);
    }),
  );
});

const button = (name: string) => screen.findByRole('button', { name });
const titleHasFocus = () =>
  waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus());

it('retira con confirmación, y aclara qué pasa con las órdenes y el stock', async () => {
  renderApp('/inventory/p1', admin);
  fireEvent.click(await button('Retirar'));
  const dialog = await screen.findByRole('dialog', { name: '¿Retirar este repuesto?' });
  expect(dialog).toHaveTextContent('Las órdenes que lo usaron lo conservan');
  expect(dialog).toHaveTextContent('El stock que queda (5)');
  expect(within(dialog).getByRole('button', { name: 'Volver' })).toHaveFocus();
  expect(calls).toEqual([]);

  fireEvent.click(within(dialog).getByRole('button', { name: 'Retirar' }));
  expect(await button('Reincorporar')).toBeInTheDocument();
  await waitFor(() => expect(dialog).not.toBeInTheDocument());
  await titleHasFocus();
  expect(calls).toEqual(['deactivate']);
  expect(screen.getByText('Repuesto retirado.')).toBeInTheDocument();
  expect(screen.getByText(/Retirado del catálogo/)).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: /stock/ })).not.toBeInTheDocument();
});

it('si falla, lo muestra en el diálogo, y al abrirlo de nuevo ya no está', async () => {
  fails = true;
  renderApp('/inventory/p1', admin);
  fireEvent.click(await button('Retirar'));
  const dialog = await screen.findByRole('dialog');
  fireEvent.click(within(dialog).getByRole('button', { name: 'Retirar' }));
  expect(await within(dialog).findByText(/Algo falló/)).toBeInTheDocument();
  fireEvent.click(within(dialog).getByRole('button', { name: 'Volver' }));
  await waitFor(() => expect(dialog).not.toBeInTheDocument());
  fireEvent.click(await button('Retirar'));
  await screen.findByRole('dialog');
  expect(screen.queryByText(/Algo falló/)).not.toBeInTheDocument();
});

it('reincorpora desde la ficha; si falla, lo avisa ahí', async () => {
  part = { ...part, isActive: false };
  fails = true;
  renderApp('/inventory/p1', admin);
  fireEvent.click(await button('Reincorporar'));
  expect(await screen.findByText(/Algo falló/)).toBeInTheDocument();
  fails = false;
  fireEvent.click(await button('Reincorporar'));
  expect(await button('Ingresar stock')).toBeInTheDocument();
  await titleHasFocus();
  expect(calls).toEqual(['activate', 'activate']);
  expect(screen.getByText('Repuesto reincorporado.')).toBeInTheDocument();
  expect(screen.queryByText(/Algo falló|Retirado del catálogo/)).not.toBeInTheDocument();
});

it('un técnico no reincorpora', async () => {
  part = { ...part, isActive: false };
  renderApp('/inventory/p1', tech);
  await screen.findByText(/Retirado del catálogo/);
  expect(screen.queryByRole('button', { name: 'Reincorporar' })).not.toBeInTheDocument();
});
