import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { User } from '../../auth/types';
import { admin, buildOrder, tech } from '../../../test/fixtures';
import { renderApp } from '../../../test/renderWithProviders';
import { api, server } from '../../../test/server';

const order = buildOrder();
const formerTech: User = {
  ...tech,
  id: '0c9cc030-6618-4001-abda-38a931ee2300',
  fullName: 'Diego Técnico',
};
let searches: string[];
let usersSearches: string[];
let response: { items: unknown[]; total: number };

beforeEach(() => {
  searches = [];
  usersSearches = [];
  response = { items: [order], total: 45 };
  server.use(
    http.get(api('/orders'), ({ request }) => {
      const { search, searchParams } = new URL(request.url);
      searches.push(search);
      return HttpResponse.json({
        ...response,
        page: Number(searchParams.get('page')),
        limit: 20,
      });
    }),
    http.get(api('/users'), ({ request }) => {
      usersSearches.push(new URL(request.url).search);
      const items = [admin, { ...formerTech, isActive: false }, tech];
      return HttpResponse.json({ items, total: 3, page: 1, limit: 100 });
    }),
    http.get(api('/orders/:id'), () => HttpResponse.json(order)),
    http.get(api('/orders/:id/history'), () => HttpResponse.json([])),
  );
});
afterEach(() => vi.unstubAllGlobals());

const lastSearch = () => new URLSearchParams(searches.at(-1));

/** Abre el listado y devuelve cómo leer la dirección. */
async function open(path: string, user: User = admin) {
  const { router } = renderApp(path, user);
  await waitFor(() => expect(searches).toHaveLength(1));
  return { router, url: () => router.state.location.search };
}

const choose = (label: string, option: string) => {
  fireEvent.mouseDown(screen.getByRole('combobox', { name: label }));
  fireEvent.click(screen.getByRole('option', { name: option }));
};

describe('qué órdenes se ven', () => {
  it('un técnico empieza en las suyas y puede ver todas', async () => {
    await open('/orders', tech);
    await screen.findByText('128');
    expect(searches).toEqual(['?page=1&limit=20&technicianId=me']);
    fireEvent.click(screen.getByRole('button', { name: 'Todas' }));
    await waitFor(() => expect(searches[1]).toBe('?page=1&limit=20'));
  });

  it('un administrador empieza en todas', async () => {
    await open('/orders');
    expect(searches).toEqual(['?page=1&limit=20']);
  });
});

describe('filtros', () => {
  it('se recuperan de la dirección y el día se busca completo en hora local', async () => {
    await open(
      '/orders?view=mine&status=LISTO&from=2027-01-15&to=2027-01-16&serialNumber=SN-1&page=2',
    );
    expect(Object.fromEntries(lastSearch())).toEqual({
      page: '2',
      limit: '20',
      technicianId: 'me',
      status: 'LISTO',
      serialNumber: 'SN-1',
      from: '2027-01-15T03:00:00.000Z',
      to: '2027-01-17T02:59:59.999Z',
    });
    expect(screen.getByLabelText('Número de serie')).toHaveValue('SN-1');
    expect(screen.getByLabelText('Ingreso desde')).toHaveValue('2027-01-15');
  });

  it('ignora lo inválido de la dirección', async () => {
    await open('/orders?view=x&status=ROTO&from=2027-02-30&page=-3');
    expect(searches).toEqual(['?page=1&limit=20']);
  });

  it('se combinan, quedan en la dirección y vuelven a la página 1', async () => {
    const { url } = await open('/orders?status=LISTO&page=2');
    fireEvent.change(screen.getByLabelText('Ingreso desde'), { target: { value: '2027-01-15' } });
    await waitFor(() => expect(url()).toBe('?status=LISTO&from=2027-01-15'));
    await waitFor(() => expect(lastSearch().get('page')).toBe('1'));
    expect(lastSearch().get('status')).toBe('LISTO');
  });

  it('busca al enviar, por DNI o por número de serie, no por los dos', async () => {
    const { url } = await open('/orders?dni=30111222');
    choose('Buscar por', 'N.º de serie');
    fireEvent.change(screen.getByLabelText('Número de serie'), { target: { value: ' SN-9 ' } });
    expect(url()).toBe('?dni=30111222');
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));
    await waitFor(() => expect(url()).toBe('?serialNumber=SN-9'));
    await waitFor(() => expect(lastSearch().get('serialNumber')).toBe('SN-9'));
    expect(lastSearch().has('dni')).toBe(false);
  });

  it('no consulta con un año a medio escribir', async () => {
    const { url } = await open('/orders');
    fireEvent.change(screen.getByLabelText('Ingreso desde'), { target: { value: '0202-01-15' } });
    expect(url()).toBe('');
  });

  it('avisa si las fechas están al revés', async () => {
    await open('/orders?from=2027-01-16&to=2027-01-15');
    expect(screen.getByText('Es anterior a "desde".')).toBeInTheDocument();
  });

  it('al volver del detalle conserva los filtros y la página', async () => {
    const { router, url } = await open('/orders?status=LISTO&page=2');
    fireEvent.click(await screen.findByRole('link', { name: 'Dell Latitude 5420' }));
    await screen.findByRole('heading', { name: 'Dell Latitude 5420' });
    act(() => void router.navigate(-1));
    await screen.findByText('21 a 40 de 45');
    expect(url()).toBe('?status=LISTO&page=2');
  });
});

describe('por técnico', () => {
  const select = () => screen.getByRole('combobox', { name: 'Técnico' });

  it('un administrador elige entre todos, también los desactivados y los administradores', async () => {
    const { url } = await open('/orders?status=LISTO&page=2');
    await waitFor(() => expect(usersSearches).toEqual(['?includeInactive=true&limit=100']));
    fireEvent.mouseDown(select());
    await screen.findByRole('option', { name: tech.fullName });
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Cualquiera',
      'Ada Administradora',
      'Diego Técnico (sin acceso)',
      'Lucía Técnica',
    ]);
    fireEvent.click(screen.getByRole('option', { name: /Diego/ }));
    await waitFor(() => expect(lastSearch().get('technicianId')).toBe(formerTech.id));
    expect(lastSearch().get('status')).toBe('LISTO');
    expect(lastSearch().get('page')).toBe('1');
    expect(new URLSearchParams(url()).get('technicianId')).toBe(formerTech.id);
  });

  it('se recupera de la dirección, y "Mis órdenes" lo reemplaza', async () => {
    const { url } = await open(`/orders?technicianId=${tech.id}`);
    await waitFor(() => expect(select()).toHaveTextContent(tech.fullName));
    expect(lastSearch().get('technicianId')).toBe(tech.id);
    fireEvent.click(screen.getByRole('button', { name: 'Mis órdenes' }));
    await waitFor(() => expect(lastSearch().get('technicianId')).toBe('me'));
    expect(url()).toBe('?view=mine');
    expect(select()).toHaveTextContent('Cualquiera');
  });

  it('un técnico no lo ve ni consulta los usuarios, aunque venga en la dirección', async () => {
    await open(`/orders?view=all&technicianId=${formerTech.id}`, tech);
    await screen.findByText('128');
    expect(screen.queryByRole('combobox', { name: 'Técnico' })).not.toBeInTheDocument();
    expect(searches).toEqual(['?page=1&limit=20']);
    expect(usersSearches).toEqual([]);
  });

  it('si la lista falla, las órdenes se ven igual y al abrirla se reintenta', async () => {
    server.use(http.get(api('/users'), () => new HttpResponse(null, { status: 500 }), { once: true }));
    await open('/orders');
    await screen.findByText(/No se pudo cargar la lista/);
    expect(screen.getByText('128')).toBeInTheDocument();
    fireEvent.mouseDown(select());
    expect(await screen.findByRole('option', { name: tech.fullName })).toBeInTheDocument();
  });
});

describe('sin resultados', () => {
  it('con filtros, ofrece quitarlos sin cambiar entre todas y las propias', async () => {
    response = { items: [], total: 0 };
    const { url } = await open('/orders?view=mine&status=LISTO&dni=1');
    await screen.findByText('Ninguna orden coincide con los filtros.');
    fireEvent.click(screen.getByRole('button', { name: 'Quitar filtros' }));
    await waitFor(() => expect(url()).toBe('?view=mine'));
    expect(screen.getByLabelText('DNI del cliente')).toHaveValue('');
  });

  it('en una página que no existe, ofrece ir a la primera', async () => {
    response = { items: [], total: 45 };
    const { url } = await open('/orders?page=99');
    fireEvent.click(await screen.findByRole('button', { name: 'Ir a la primera página' }));
    await waitFor(() => expect(url()).toBe(''));
  });
});

describe('cada orden', () => {
  // jsdom no mide pantallas: `matches` decide si se ve la tabla o las filas apiladas.
  it.each([
    ['escritorio', true, 'table'],
    ['celular', false, 'list'],
  ])('en %s muestra los mismos datos', async (_name, matches, role) => {
    vi.stubGlobal('matchMedia', (media: string) => ({
      matches,
      media,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    response = {
      items: [order, buildOrder({ id: 'nueva', folio: 129, status: 'RECIBIDO', totalAmount: 0 })],
      total: 2,
    };
    await open('/orders');
    await screen.findByText('128');
    const list = within(screen.getByRole(role));
    for (const text of ['Clara Gómez', 'Laptop', /31 dic/]) {
      expect(list.getAllByText(text)).toHaveLength(2);
    }
    for (const text of ['En reparación', '$ 130', 'Recibido', 'Sin presupuesto']) {
      expect(list.getByText(text)).toBeInTheDocument();
    }
    expect(list.getAllByRole('link')[0]).toHaveAttribute('href', `/orders/${order.id}`);
  });
});
