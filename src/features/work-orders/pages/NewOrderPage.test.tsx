import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import type { Client } from '../../clients/types';
import { buildClient, buildOrder, tech } from '../../../test/fixtures';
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
  await waitFor(() =>
    expect(screen.getByRole('heading', { name: 'Paso 2 de 2: equipo' })).toHaveFocus(),
  );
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

describe('cliente nuevo', () => {
  const nueva = buildClient({ id: 'nueva', fullname: 'Nora Nueva', dni: '40111222' });
  const write = (label: RegExp, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Crear cliente' }));

  /** Abre el formulario desde una búsqueda. */
  async function openForm(searched: string) {
    const { router } = renderApp('/orders/new', tech);
    search(searched);
    fireEvent.click(await screen.findByRole('button', { name: 'Crear cliente' }));
    await screen.findByRole('heading', { name: 'Paso 1 de 2: cliente nuevo' });
    return router;
  }

  it('carga lo buscado como nombre, o como DNI si tiene números', async () => {
    const router = await openForm('Nora Nueva');
    expect(screen.getByLabelText(/Nombre completo/)).toHaveValue('Nora Nueva');
    expect(screen.getByLabelText(/DNI/)).toHaveValue('');
    expect(screen.getByLabelText(/DNI/)).toHaveFocus();

    await act(() => router.navigate(-1));
    expect(box()).toHaveValue('Nora Nueva');
    search('40111222');
    fireEvent.click(await screen.findByRole('button', { name: 'Crear cliente' }));
    expect(await screen.findByLabelText(/DNI/)).toHaveValue('40111222');
    expect(screen.getByLabelText(/Nombre completo/)).toHaveValue('');
  });

  it('crea el cliente y sigue con él, sin enviar los opcionales vacíos', async () => {
    let body: unknown;
    server.use(
      http.post(api('/clients'), async ({ request }) => {
        body = await request.json();
        catalog(nueva);
        return HttpResponse.json(nueva, { status: 201 });
      }),
    );
    const router = await openForm('Nora Nueva');
    submit();
    expect(await screen.findAllByText('Es obligatorio.')).toHaveLength(2);
    write(/Correo/, 'nora@');
    write(/DNI/, ' 40111222 ');
    write(/Teléfono/, '11 5555-0199');
    submit();
    expect(await screen.findByText(/correo electrónico válido/)).toBeInTheDocument();
    expect(body).toBeUndefined();

    write(/Correo/, '');
    write(/Notas/, 'Prefiere WhatsApp');
    submit();
    expect(await screen.findByRole('region', { name: 'Cliente' })).toHaveTextContent('Nora Nueva');
    expect(body).toEqual({
      fullname: 'Nora Nueva',
      dni: '40111222',
      phone: '11 5555-0199',
      notes: 'Prefiere WhatsApp',
    });
    // "Atrás" no vuelve al formulario: crearía otro.
    await act(() => router.navigate(-1));
    expect(box()).toBeInTheDocument();
  });

  it('si el DNI ya existe, marca el campo y ofrece usar ese cliente', async () => {
    server.use(http.post(api('/clients'), () => apiFailure(409, 'DNI_ALREADY_EXISTS', 'DNI repetido')));
    await openForm('Klara');
    write(/DNI/, clara.dni);
    write(/Teléfono/, '11 5555-0199');
    submit();
    expect(await screen.findByText('DNI repetido')).toBeInTheDocument();
    expect(screen.getByLabelText(/DNI/)).toBeInvalid();
    const use = await screen.findByRole('button', { name: 'Usar este cliente' });
    // Al corregir el DNI, la oferta deja de corresponder.
    write(/DNI/, '999');
    await waitFor(() => expect(use).not.toBeInTheDocument());
    write(/DNI/, clara.dni);
    submit();
    fireEvent.click(await screen.findByRole('button', { name: 'Usar este cliente' }));
    expect(await screen.findByRole('region', { name: 'Cliente' })).toHaveTextContent('Clara Gómez');
  });

  it('si falla por otra causa, conserva lo escrito', async () => {
    server.use(http.post(api('/clients'), () => apiFailure(500, 'INTERNAL_SERVER_ERROR', 'Falló')));
    await openForm('Nora Nueva');
    write(/DNI/, '40111222');
    write(/Teléfono/, '11 5555-0199');
    submit();
    expect(await screen.findByText(/Falló/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Teléfono/)).toHaveValue('11 5555-0199');
  });
});

describe('equipo', () => {
  const created = buildOrder({ id: 'creada', folio: 245, status: 'RECIBIDO' });
  const write = (label: RegExp, value: string) =>
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Crear orden' }));

  async function openStep() {
    const app = renderApp(`/orders/new?clientId=${clara.id}`, tech);
    await screen.findByLabelText(/Marca/);
    return app;
  }
  function fill() {
    fireEvent.change(screen.getByRole('combobox', { name: /Tipo de equipo/ }), {
      target: { value: 'Proyector' },
    });
    write(/Marca/, ' Epson ');
    write(/Falla reportada/, 'No enciende');
  }
  function accept() {
    const bodies: unknown[] = [];
    server.use(
      http.post(api('/orders'), async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json(created, { status: 201 });
      }),
      http.get(api('/orders/creada'), () => HttpResponse.json(created)),
      http.get(api('/orders/creada/history'), () => HttpResponse.json([])),
    );
    return bodies;
  }

  it('crea una sola orden con un doble clic, y muestra el número para el cliente', async () => {
    const bodies = accept();
    const { router } = await openStep();
    submit();
    expect(await screen.findAllByText('Es obligatorio.')).toHaveLength(3);
    expect(screen.getByRole('combobox', { name: /Tipo de equipo/ })).toHaveFocus();
    fill();
    write(/Entrega prevista/, '2027-01-15');
    submit();
    submit();
    expect(await screen.findByText(/El número para el cliente es 245/)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/orders/creada');
    expect(bodies).toEqual([
      {
        clientId: clara.id,
        equipmentType: 'Proyector',
        brand: 'Epson',
        reportedFailure: 'No enciende',
        deliveryDate: '2027-01-15',
      },
    ]);
  });

  it('sugiere tipos de equipo', async () => {
    await openStep();
    const type = screen.getByRole('combobox', { name: /Tipo de equipo/ });
    fireEvent.change(type, { target: { value: 'lap' } });
    fireEvent.click(await screen.findByRole('option', { name: 'Laptop' }));
    expect(type).toHaveValue('Laptop');
  });

  it('al cambiar de cliente conserva lo escrito', async () => {
    await openStep();
    fill();
    fireEvent.click(screen.getByRole('button', { name: 'Cambiar cliente' }));
    search('clara');
    fireEvent.click(await screen.findByRole('button', { name: /28111222/ }));
    expect(await screen.findByLabelText(/Marca/)).toHaveValue(' Epson ');
    expect(screen.getByRole('combobox', { name: /Tipo de equipo/ })).toHaveValue('Proyector');
    expect(screen.getByLabelText(/Falla reportada/)).toHaveValue('No enciende');
  });

  it('si falla, conserva lo escrito y permite reintentar', async () => {
    server.use(http.post(api('/orders'), () => apiFailure(500, 'INTERNAL_SERVER_ERROR', 'Falló')));
    await openStep();
    fill();
    submit();
    expect(await screen.findByText(/Falló/)).toBeInTheDocument();
    const bodies = accept();
    submit();
    expect(await screen.findByText(/El número para el cliente es 245/)).toBeInTheDocument();
    expect(bodies).toHaveLength(1);
  });
});
