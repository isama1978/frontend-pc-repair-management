import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';
import { buildClient, tech } from '../../../test/fixtures';
import { renderApp } from '../../../test/renderWithProviders';
import { api, apiFailure, server } from '../../../test/server';
import type { Client } from '../types';

const clara = buildClient({ email: 'clara@example.com' });
const bruno = buildClient({ id: 'c2', dni: 'AB-9', fullname: 'Bruno Díaz', phone: null });

let clients: Client[];
let queries: string[];

/** Como la API: el nombre por partes y el DNI exacto. */
beforeEach(() => {
  clients = [bruno, clara];
  queries = [];
  server.use(
    http.get(api('/orders'), () => HttpResponse.json({ items: [], total: 0, page: 1, limit: 20 })),
    http.get(api('/clients/:id'), ({ params }) =>
      HttpResponse.json(clients.find(({ id }) => id === params.id)),
    ),
    http.get(api('/clients'), ({ request }) => {
      const params = new URL(request.url).searchParams;
      queries.push(params.toString());
      const name = params.get('name')?.toLowerCase() ?? '';
      const dni = params.get('dni');
      const page = Number(params.get('page') ?? 1);
      const found = clients.filter((client) =>
        dni ? client.dni === dni : client.fullname.toLowerCase().includes(name),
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
const box = () => screen.getByRole('textbox', { name: 'Nombre o DNI' });
const search = (text: string) => {
  fireEvent.change(box(), { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));
};

it('muestra los datos de contacto y está en el menú', async () => {
  renderApp('/clients', tech);
  await waitFor(() =>
    expect(rows()).toEqual([
      'Bruno DíazDNI AB-9 · Sin teléfonoSin correo',
      'Clara GómezDNI 30111222 · Tel. 11 5555-0101clara@example.com',
    ]),
  );
  // Sin búsqueda, un solo pedido.
  expect(queries).toEqual(['page=1&limit=20']);
  fireEvent.click(screen.getByRole('button', { name: 'Abrir el menú' }));
  expect(await screen.findByRole('link', { name: 'Clientes' })).toHaveAttribute(
    'aria-current',
    'page',
  );
});

it('busca por parte del nombre o por DNI, y "atrás" recupera la búsqueda', async () => {
  const { router } = renderApp('/clients', tech);
  await screen.findByText('Bruno Díaz');
  search(' clara ');
  await waitFor(() => expect(rows()).toHaveLength(1));
  expect(rows()[0]).toContain('Clara');
  expect(router.state.location.search).toBe('?search=clara');

  search('AB-9');
  await waitFor(() => expect(rows()[0]).toContain('Bruno'));
  expect(screen.getByText('1 a 1 de 1')).toBeInTheDocument();

  await act(() => router.navigate(-1));
  expect(box()).toHaveValue('clara');
  await waitFor(() => expect(rows()[0]).toContain('Clara'));
  fireEvent.click(screen.getByRole('button', { name: 'Quitar búsqueda' }));
  await waitFor(() => expect(rows()).toHaveLength(2));
  expect(box()).toHaveValue('');
});

it('no repite a quien coincide por nombre y por DNI', async () => {
  clients = [buildClient({ dni: 'Ana', fullname: 'Ana Ruiz' })];
  renderApp('/clients?search=Ana', tech);
  await waitFor(() => expect(rows()).toHaveLength(1));
  expect(screen.getByText('1 a 1 de 1')).toBeInTheDocument();
});

it('pasa de página, y buscar vuelve a la primera', async () => {
  clients = Array.from({ length: 21 }, (_, i) =>
    buildClient({ id: `c${i}`, dni: `${i}`, fullname: `Cliente ${i}` }),
  );
  const { router } = renderApp('/clients', tech);
  await screen.findByText('1 a 20 de 21');
  fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' }));
  expect(await screen.findByText('21 a 21 de 21')).toBeInTheDocument();
  search('cliente 3');
  expect(await screen.findByText('1 a 1 de 1')).toBeInTheDocument();
  expect(router.state.location.search).toBe('?search=cliente+3');
});

it('explica cada lista vacía', async () => {
  const { router } = renderApp('/clients?page=5', tech);
  fireEvent.click(await screen.findByRole('button', { name: 'Ir a la primera página' }));
  await screen.findByText('Bruno Díaz');
  clients = [];
  await act(() => router.navigate('/clients?search=x'));
  expect(await screen.findByText('Ningún cliente coincide.')).toBeInTheDocument();
  expect(screen.getByText(/Revisá los acentos/)).toBeInTheDocument();
  await act(() => router.navigate('/clients'));
  expect(await screen.findByRole('link', { name: 'Crear el primer cliente' })).toBeInTheDocument();
});

it('registra al que no encuentra, con lo ya escrito, y abre su ficha', async () => {
  server.use(
    http.post(api('/clients'), async ({ request }) => {
      const created = buildClient({ ...((await request.json()) as Partial<Client>), id: 'c3' });
      clients = [...clients, created];
      return HttpResponse.json(created, { status: 201 });
    }),
  );
  const { router } = renderApp('/clients?search=Eva', tech);
  fireEvent.click(await screen.findByRole('link', { name: 'Crear cliente' }));
  expect(screen.getByLabelText(/Nombre completo/)).toHaveValue('Eva');
  fireEvent.click(screen.getByRole('button', { name: 'Volver' }));
  expect(router.state.location.search).toBe('?search=Eva');

  fireEvent.click(await screen.findByRole('link', { name: 'Nuevo cliente' }));
  fireEvent.change(screen.getByLabelText(/DNI/), { target: { value: '99' } });
  fireEvent.change(screen.getByLabelText(/Teléfono/), { target: { value: '11' } });
  fireEvent.click(screen.getByRole('button', { name: 'Crear cliente' }));
  expect(await screen.findByRole('heading', { name: 'Eva' })).toBeInTheDocument();
  expect(screen.getByText('Cliente creado.')).toBeInTheDocument();
  expect(router.state.location.pathname).toBe('/clients/c3');
});

it('si el DNI ya existe, lleva a ese cliente', async () => {
  server.use(http.post(api('/clients'), () => apiFailure(409, 'DNI_ALREADY_EXISTS')));
  renderApp('/clients/new', tech);
  for (const [label, value] of [
    [/Nombre completo/, 'Otra'],
    [/DNI/, clara.dni],
    [/Teléfono/, '11'],
  ] as const) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
  fireEvent.click(screen.getByRole('button', { name: 'Crear cliente' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Ver este cliente' }));
  expect(await screen.findByRole('heading', { name: 'Clara Gómez' })).toBeInTheDocument();
});
