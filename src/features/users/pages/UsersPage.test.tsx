import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, expect, it } from 'vitest';
import { admin, tech } from '../../../test/fixtures';
import { renderApp } from '../../../test/renderWithProviders';
import { api, server } from '../../../test/server';
import type { User } from '../../auth/types';

const former: User = {
  ...tech,
  id: 'u3',
  email: 'bruno@example.com',
  fullName: 'Bruno Anterior',
  isActive: false,
};

let queries: string[];

/** Como la API. */
beforeEach(() => {
  queries = [];
  server.use(
    http.get(api('/users'), ({ request }) => {
      const params = new URL(request.url).searchParams;
      queries.push(params.toString());
      const text = (params.get('search') ?? '').toLowerCase();
      const page = Number(params.get('page'));
      const found = [admin, former, tech].filter(
        (user) =>
          `${user.fullName} ${user.email}`.toLowerCase().includes(text) &&
          (user.isActive || params.get('includeInactive') === 'true') &&
          (!params.get('role') || user.role === params.get('role')),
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
const pickRole = (name: string) => {
  fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Rol' }));
  fireEvent.click(screen.getByRole('option', { name }));
};

it('muestra quién tiene acceso, y cuál es la propia cuenta', async () => {
  renderApp('/users', admin);
  await waitFor(() => expect(rows()).toHaveLength(2));
  expect(rows()).toEqual([
    expect.stringMatching(/^Ada Administradora \(vos\)admin@example\.com.*AdministradorActivo$/),
    expect.stringMatching(/^Lucía Técnicatech@example\.com.*TécnicoActivo$/),
  ]);
  expect(queries).toEqual(['page=1&limit=20']);
});

it('busca, filtra por rol e incluye a los desactivados', async () => {
  const { router } = renderApp('/users', admin);
  await waitFor(() => expect(rows()).toHaveLength(2));
  pickRole('Técnico');
  await waitFor(() => expect(rows()).toHaveLength(1));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Incluir desactivados' }));
  await waitFor(() => expect(rows()).toHaveLength(2));
  expect(rows()[0]).toMatch(/^Bruno Anterior.*Desactivado$/);

  fireEvent.change(screen.getByRole('textbox', { name: 'Nombre o correo' }), {
    target: { value: 'tech@' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));
  await waitFor(() => expect(rows()).toHaveLength(1));
  expect(router.state.location.search).toBe('?role=TECH&inactive=1&search=tech%40');

  await act(() => router.navigate(-1));
  await waitFor(() => expect(rows()).toHaveLength(2));
  pickRole('Todos');
  await waitFor(() => expect(rows()).toHaveLength(3));
});

it('ignora un rol inventado y explica la lista vacía', async () => {
  const { router } = renderApp('/users?role=JEFE', admin);
  await waitFor(() => expect(rows()).toHaveLength(2));
  await act(() => router.navigate('/users?search=zzz'));
  expect(await screen.findByText('Ningún usuario coincide.')).toBeInTheDocument();
  await act(() => router.navigate('/users?page=4'));
  fireEvent.click(await screen.findByRole('button', { name: 'Ir a la primera página' }));
  await waitFor(() => expect(rows()).toHaveLength(2));
});
