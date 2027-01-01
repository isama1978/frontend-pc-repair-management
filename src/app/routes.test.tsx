import { fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import type { OrderHistoryEntry } from '../features/work-orders/types';
import { admin, buildOrder, sessionOf, tech } from '../test/fixtures';
import { renderApp } from '../test/renderWithProviders';
import { api, apiFailure, server } from '../test/server';

const order = buildOrder();
const orderPath = `/orders/${order.id}`;
const entry: Partial<OrderHistoryEntry> = {
  id: 'h1',
  newStatus: 'REPARANDO',
  createdAt: order.createdAt,
  notes: 'Aprobado',
};
const historyOf = (...entries: Partial<OrderHistoryEntry>[]) =>
  http.get(api(`${orderPath}/history`), () => HttpResponse.json(entries));

describe('ingreso', () => {
  const submit = () => {
    fireEvent.change(screen.getByLabelText(/Correo/), { target: { value: tech.email } });
    fireEvent.change(screen.getByLabelText(/Contraseña/), { target: { value: 'secreta' } });
    fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
  };

  it('lleva a las órdenes', async () => {
    server.use(
      http.post(api('/auth/login'), () => HttpResponse.json(sessionOf(tech))),
      http.get(api('/orders'), () =>
        HttpResponse.json({ items: [order], total: 1, page: 1, limit: 20 }),
      ),
    );
    renderApp('/login');
    submit();
    expect(await screen.findByText('128')).toBeInTheDocument();
    expect(screen.getByText('$ 130')).toBeInTheDocument();
  });

  it('muestra el error de la API sin avisar que la sesión terminó', async () => {
    server.use(
      http.post(api('/auth/login'), () => apiFailure(401, 'INVALID_CREDENTIALS', 'Datos incorrectos')),
    );
    const { store } = renderApp('/login');
    submit();
    expect(await screen.findByText('Datos incorrectos')).toBeInTheDocument();
    expect(store.getState().auth.expired).toBe(false);
  });
});

describe('dirección inexistente', () => {
  it('lo avisa sin redirigir y ofrece ir al inicio', async () => {
    const { router } = renderApp('/no-existe');
    expect(await screen.findByRole('heading', { name: 'No encontrado' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/no-existe');

    fireEvent.click(screen.getByRole('link', { name: 'Ir al inicio' }));
    expect(await screen.findByLabelText(/Correo/)).toBeInTheDocument();
  });
});

describe('marco', () => {
  const openSections = () => fireEvent.click(screen.getByRole('button', { name: 'Abrir el menú' }));

  it('solo un administrador ve y abre "Usuarios"', async () => {
    renderApp('/users', admin);
    expect(screen.getByRole('heading', { name: 'Usuarios' })).toBeInTheDocument();
    openSections();
    expect(await screen.findByRole('link', { name: 'Usuarios' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('un técnico que escribe la dirección ve que no tiene permiso', async () => {
    renderApp('/users', tech);
    expect(screen.getByRole('heading', { name: 'No tenés permiso' })).toBeInTheDocument();
    openSections();
    expect(await screen.findByRole('link', { name: 'Órdenes' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Usuarios' })).not.toBeInTheDocument();
  });

  it('el menú del usuario cambia el idioma y cierra la sesión', async () => {
    renderApp('/users', tech);
    fireEvent.click(screen.getByRole('button', { name: /Tu cuenta/ }));
    expect(screen.getByText('Técnico')).toBeInTheDocument();
    expect(screen.getByRole('menuitemradio', { name: 'Español' })).toBeChecked();
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'English' }));
    expect(screen.getByText('You do not have access')).toBeInTheDocument();

    fireEvent.click(await screen.findByRole('button', { name: /Your account/ }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sign out' }));
    expect(await screen.findByLabelText(/Password/)).toBeInTheDocument();
  });
});

describe('listado de órdenes', () => {
  it('ofrece reintentar si falla y avisa si no hay resultados', async () => {
    let fail = true;
    server.use(
      http.get(api('/orders'), () =>
        fail
          ? apiFailure(500, 'INTERNAL_ERROR', 'Algo falló')
          : HttpResponse.json({ items: [], total: 0, page: 1, limit: 20 }),
      ),
    );
    renderApp('/orders', tech);
    expect(screen.getByText('Cargando…')).toBeInTheDocument();
    expect(await screen.findByText(/Algo falló/)).toBeInTheDocument();
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText(/No se encontraron órdenes/)).toBeInTheDocument();
  });

  it('avisa si el servidor demora más de 3 segundos', async () => {
    let respond = () => {};
    const wait = new Promise<void>((resolve) => (respond = resolve));
    server.use(
      http.get(api('/orders'), async () => {
        await wait;
        return HttpResponse.json({ items: [order], total: 1, page: 1, limit: 20 });
      }),
    );
    renderApp('/orders', tech);
    await new Promise((resolve) => setTimeout(resolve, 2000));
    expect(screen.queryByText(/El servidor está demorando/)).not.toBeInTheDocument();
    expect(await screen.findByText(/El servidor está demorando/, {}, { timeout: 3000 })).toBeVisible();
    respond();
    await screen.findByText('128');
    expect(screen.queryByText(/El servidor está demorando/)).not.toBeInTheDocument();
  }, 15_000);

  it('un técnico empieza en las suyas y puede ver todas', async () => {
    const searches: string[] = [];
    server.use(
      http.get(api('/orders'), ({ request }) => {
        searches.push(new URL(request.url).search);
        return HttpResponse.json({ items: [order], total: 45, page: 1, limit: 20 });
      }),
    );
    renderApp('/orders', tech);
    await screen.findByText('128');
    expect(screen.getByText('1 a 20 de 45')).toBeInTheDocument();
    expect(searches).toEqual(['?page=1&limit=20&technicianId=me']);

    fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' }));
    await waitFor(() => expect(searches[1]).toBe('?page=2&limit=20&technicianId=me'));
    fireEvent.click(screen.getByRole('button', { name: 'Todas' }));
    await waitFor(() => expect(searches[2]).toBe('?page=1&limit=20'));
  });

  it('vuelve al ingreso y avisa si la sesión terminó', async () => {
    server.use(http.get(api('/orders'), () => apiFailure(401, 'UNAUTHORIZED')));
    renderApp('/orders', tech);
    expect(await screen.findByText(/Tu sesión terminó/)).toBeInTheDocument();
  });
});

describe('detalle de una orden', () => {
  it('se abre con un enlace directo y cambia de estado con una nota', async () => {
    let body: unknown;
    let histories = 0;
    server.use(
      http.get(api(orderPath), () => HttpResponse.json(order)),
      http.get(api(`${orderPath}/history`), () => {
        histories += 1;
        return HttpResponse.json([entry]);
      }),
      http.patch(api(`${orderPath}/status`), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(buildOrder({ status: 'TESTEANDO' }));
      }),
    );
    renderApp(orderPath, tech);
    expect(await screen.findByRole('heading', { name: 'Orden 128 · En reparación' })).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'Guardar estado' }));
    expect(screen.getByText(/5 caracteres o más/)).toBeInTheDocument();
    expect(body).toBeUndefined();

    fireEvent.change(screen.getByLabelText(/Nota/), { target: { value: 'Batería cambiada' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar estado' }));
    expect(await screen.findByRole('heading', { name: 'Orden 128 · En prueba' })).toBeVisible();
    expect(body).toEqual({ status: 'TESTEANDO', notes: 'Batería cambiada' });
    expect(screen.getByText('Estado actualizado.')).toBeInTheDocument();
    await waitFor(() => expect(histories).toBe(2));
  });

  it('quita un repuesto con el id del renglón, no con el del inventario', async () => {
    let removed: unknown;
    server.use(
      http.get(api(orderPath), () => HttpResponse.json(order)),
      historyOf(entry),
      http.delete(api(`${orderPath}/parts/:orderPartId`), ({ params }) => {
        removed = params.orderPartId;
        return HttpResponse.json(buildOrder({ parts: [], totalAmount: 60 }));
      }),
    );
    renderApp(orderPath, tech);
    fireEvent.click(await screen.findByRole('button', { name: /Quitar repuesto/ }));
    expect(await screen.findByText('No se usaron repuestos.')).toBeInTheDocument();
    expect(removed).toBe(order.parts[0].id);
  });

  it('recarga la orden si otra persona la cambió', async () => {
    let status: 'REPARANDO' | 'TESTEANDO' = 'REPARANDO';
    server.use(
      http.get(api(orderPath), () => HttpResponse.json(buildOrder({ status }))),
      historyOf(entry),
      http.patch(api(`${orderPath}/status`), () => apiFailure(400, 'INVALID_STATUS_TRANSITION')),
    );
    renderApp(orderPath, tech);
    fireEvent.change(await screen.findByLabelText(/Nota/), { target: { value: 'Terminado' } });
    status = 'TESTEANDO';
    fireEvent.click(screen.getByRole('button', { name: 'Guardar estado' }));
    expect(await screen.findByRole('heading', { name: 'Orden 128 · En prueba' })).toBeVisible();
  });

  it('muestra en modo lectura la orden de otro técnico', async () => {
    const foreign = buildOrder({ technician: { id: 'otro', fullName: 'Diego' } });
    server.use(http.get(api(orderPath), () => HttpResponse.json(foreign)), historyOf(entry));
    renderApp(orderPath, tech);
    expect(await screen.findByText(/es de otro técnico/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Guardar estado' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Quitar repuesto/ })).not.toBeInTheDocument();
  });
});
