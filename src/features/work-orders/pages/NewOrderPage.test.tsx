import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';
import type { Client } from '../../clients/types';
import { buildClient, tech } from '../../../test/fixtures';
import { renderApp } from '../../../test/renderWithProviders';
import { api, apiFailure, server } from '../../../test/server';

const clara = buildClient();
const homonym = buildClient({ id: 'c2', dni: '28111222', phone: null });

let queries: string[];
let total: number | undefined;

/** Como la API: el nombre por partes, distinguiendo acentos, y el DNI exacto. */
function catalog(...clients: Client[]) {
  server.use(
    http.get(api('/clients'), ({ request }) => {
      const params = new URL(request.url).searchParams;
      queries.push(params.toString());
      const name = params.get('name')?.toLowerCase();
      const items = clients.filter((client) =>
        name ? client.fullname.toLowerCase().includes(name) : client.dni === params.get('dni'),
      );
      return HttpResponse.json({ items, total: total ?? items.length, page: 1, limit: 20 });
    }),
    http.get(api('/clients/:id'), ({ params }) => {
      const client = clients.find(({ id }) => id === params.id);
      return client ? HttpResponse.json(client) : apiFailure(404, 'CLIENT_NOT_FOUND');
    }),
  );
}

beforeEach(() => {
  queries = [];
  total = undefined;
  catalog(clara, homonym);
});

const box = () => screen.getByRole('searchbox', { name: 'Nombre o DNI' });
const search = (text: string) => fireEvent.change(box(), { target: { value: text } });
const options = () =>
  screen.queryAllByRole('listitem').map((option) => option.textContent);

it('busca por parte del nombre y muestra DNI y teléfono para distinguir homónimos', async () => {
  renderApp('/orders/new', tech);
  expect(box()).toHaveFocus();
  search('c');
  search('clara');
  await screen.findByRole('list', { name: 'Clientes encontrados' });
  expect(options()).toEqual([
    'Clara GómezDNI 30111222 · Tel. 11 5555-0101',
    'Clara GómezDNI 28111222 · Sin teléfono',
  ]);
  // Una sola vez por búsqueda, y nunca con una letra.
  expect(queries.sort()).toEqual(['dni=clara', 'name=clara']);
});

it('busca por DNI exacto', async () => {
  renderApp('/orders/new', tech);
  search(' 28111222 ');
  await waitFor(() => expect(options()).toHaveLength(1));
  expect(options()[0]).toContain('28111222');
});

it('sin resultados sugiere revisar los acentos', async () => {
  renderApp('/orders/new', tech);
  search('gomez');
  expect(await screen.findByText('Ningún cliente coincide.')).toBeInTheDocument();
  expect(screen.getByText(/Revisá los acentos/)).toBeInTheDocument();
});

it('avisa si hay más de los que muestra', async () => {
  total = 30;
  renderApp('/orders/new', tech);
  search('clara');
  expect(await screen.findByText(/Hay más clientes/)).toBeInTheDocument();
});

it('al elegir pasa al segundo paso, y al volver conserva la búsqueda', async () => {
  const { router } = renderApp('/orders/new', tech);
  search('clara');
  fireEvent.click(await screen.findByRole('button', { name: /30111222/ }));
  expect(await screen.findByRole('region', { name: 'Cliente' })).toHaveTextContent('Clara Gómez');
  expect(screen.getByRole('heading', { name: 'Paso 2 de 2: equipo' })).toHaveFocus();
  expect(router.state.location.search).toBe(`?clientId=${clara.id}`);

  await act(() => router.navigate(-1));
  expect(box()).toHaveValue('clara');
  fireEvent.click(await screen.findByRole('button', { name: /30111222/ }));
  fireEvent.click(await screen.findByRole('button', { name: 'Cambiar cliente' }));
  expect(box()).toHaveValue('clara');
});

it('llega con el cliente ya elegido', async () => {
  renderApp(`/orders/new?clientId=${clara.id}`, tech);
  expect(await screen.findByRole('region', { name: 'Cliente' })).toHaveTextContent('30111222');
  expect(screen.queryByRole('searchbox')).not.toBeInTheDocument();
});

it('si ese cliente no existe, lo avisa y deja elegir otro', async () => {
  renderApp('/orders/new?clientId=otro', tech);
  expect(await screen.findByText(/Ese cliente no existe/)).toBeInTheDocument();
  search('clara');
  fireEvent.click(await screen.findByRole('button', { name: /30111222/ }));
  expect(await screen.findByRole('region', { name: 'Cliente' })).toBeInTheDocument();
});

it('si falla la búsqueda, se puede reintentar', async () => {
  let fails = true;
  server.use(
    http.get(api('/clients'), () =>
      fails
        ? apiFailure(500, 'INTERNAL_SERVER_ERROR')
        : HttpResponse.json({ items: [clara], total: 1, page: 1, limit: 20 }),
    ),
  );
  renderApp('/orders/new', tech);
  search('clara');
  const retry = await screen.findByRole('button', { name: 'Reintentar' });
  await waitFor(() => expect(retry).toBeEnabled());
  fails = false;
  fireEvent.click(retry);
  await waitFor(() => expect(options()).toHaveLength(1));
});
