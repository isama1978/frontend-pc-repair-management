import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';
import { buildClient, buildOrder, tech } from '../../../test/fixtures';
import { renderApp } from '../../../test/renderWithProviders';
import { api, apiFailure, server } from '../../../test/server';
import type { Client } from '../types';

const other = buildClient({ id: 'c2', dni: '28111222', fullname: 'Bruno Díaz' });
const orders = Array.from({ length: 21 }, (_, i) => buildOrder({ id: `o${i}`, folio: 100 + i }));

let clara: Client;
let sent: unknown[];
let orderQueries: string[];

beforeEach(() => {
  clara = buildClient({ email: 'clara@example.com', notes: 'Prefiere WhatsApp' });
  sent = [];
  orderQueries = [];
  server.use(
    http.get(api('/clients'), ({ request }) => {
      const dni = new URL(request.url).searchParams.get('dni');
      const items = [clara, other].filter((client) => client.dni === dni);
      return HttpResponse.json({ items, total: items.length, page: 1, limit: 20 });
    }),
    http.get(api('/clients/:id'), ({ params }) => {
      const client = [clara, other].find(({ id }) => id === params.id);
      return client ? HttpResponse.json(client) : apiFailure(404, 'CLIENT_NOT_FOUND');
    }),
    http.patch(api('/clients/:id'), async ({ request }) => {
      const changes = (await request.json()) as Partial<Client>;
      sent.push(changes);
      if (changes.dni === other.dni) return apiFailure(409, 'DNI_ALREADY_EXISTS', 'DNI repetido');
      clara = { ...clara, ...changes };
      return HttpResponse.json(clara);
    }),
    http.get(api('/orders'), ({ request }) => {
      const params = new URL(request.url).searchParams;
      orderQueries.push(params.toString());
      const page = Number(params.get('page'));
      const own = params.get('dni') === '30111222' ? orders : [];
      return HttpResponse.json({
        items: own.slice((page - 1) * 20, page * 20),
        total: own.length,
        page,
        limit: 20,
      });
    }),
  );
});

const path = () => `/clients/${clara.id}`;
const title = (name: string) => screen.findByRole('heading', { level: 1, name });
const write = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const save = () => fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
const openEdit = async () =>
  fireEvent.click(await screen.findByRole('button', { name: 'Editar datos' }));

it('muestra sus datos y sus órdenes, con enlace a cada una', async () => {
  const { router } = renderApp(path(), tech);
  await title('Clara Gómez');
  for (const text of ['30111222', '11 5555-0101', 'clara@example.com', 'Prefiere WhatsApp']) {
    expect(screen.getByText(text)).toBeInTheDocument();
  }
  expect(screen.getByText('Dirección').nextSibling).toHaveTextContent('Sin datos');

  const list = await screen.findByRole('list');
  expect(within(list).getAllByRole('link')[0]).toHaveAttribute('href', '/orders/o0');
  // Sería repetir el título en cada fila.
  expect(within(list).queryByText('Clara Gómez')).not.toBeInTheDocument();
  expect(orderQueries).toEqual(['dni=30111222&page=1&limit=20']);

  fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' }));
  expect(await screen.findByText('21 a 21 de 21')).toBeInTheDocument();
  expect(router.state.location.search).toBe('?page=2');
});

it('abre una orden nueva con el cliente ya elegido', async () => {
  renderApp(path(), tech);
  fireEvent.click(await screen.findByRole('link', { name: 'Nueva orden' }));
  expect(await screen.findByRole('region', { name: 'Cliente' })).toHaveTextContent('Clara Gómez');
});

it('al editar envía solo lo que cambió, y null por lo que se vació', async () => {
  const { router } = renderApp(path(), tech);
  await openEdit();
  expect(screen.getByLabelText(/Nombre completo/)).toHaveFocus();
  write(/Nombre completo/, 'Clara Gómez Ruiz');
  write(/Correo/, '');
  save();
  const heading = await title('Clara Gómez Ruiz');
  // El foco llega en un efecto, apenas después de mostrarse.
  await waitFor(() => expect(heading).toHaveFocus());
  expect(sent).toEqual([{ fullname: 'Clara Gómez Ruiz', email: null }]);
  expect(screen.getByText('Cambios guardados.')).toBeInTheDocument();
  expect(router.state.location.search).toBe('');
});

it('sin cambios no envía nada, y volver los descarta', async () => {
  renderApp(path(), tech);
  await openEdit();
  save();
  await title('Clara Gómez');
  await openEdit();
  write(/Teléfono/, '99');
  fireEvent.click(screen.getByRole('button', { name: 'Volver' }));
  await title('Clara Gómez');
  expect(screen.getByText('11 5555-0101')).toBeInTheDocument();
  expect(sent).toEqual([]);
});

it('si el DNI es de otro, marca el campo y permite ver a ese cliente', async () => {
  renderApp(`${path()}?edit=1`, tech);
  await title('Editar datos');
  write(/DNI/, other.dni);
  save();
  expect(await screen.findByText('DNI repetido')).toBeInTheDocument();
  fireEvent.click(await screen.findByRole('button', { name: 'Ver este cliente' }));
  await title('Bruno Díaz');
  expect(await screen.findByText('Todavía no tiene órdenes.')).toBeInTheDocument();
});

it('avisa si el cliente no existe, y se llega desde el listado', async () => {
  const { router } = renderApp('/clients/otro', tech);
  await title('No encontrado');
  expect(screen.getByRole('link', { name: 'Ver los clientes' })).toHaveAttribute('href', '/clients');
  await act(() => router.navigate('/clients?search=30111222'));
  expect(await screen.findByRole('link', { name: 'Clara Gómez' })).toHaveAttribute('href', path());
});
