import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { setupStore } from '../../app/store';
import { syncSessionAcrossTabs } from '../../app/syncSessionAcrossTabs';
import { admin, buildOrder, sessionOf, tech } from '../../test/fixtures';
import { renderApp } from '../../test/renderWithProviders';
import { api, apiFailure, server } from '../../test/server';
import { workOrdersApi } from '../work-orders/api/workOrdersApi';
import { saveSession } from './sessionStorage';
import { logout, sessionStarted } from './slice/authSlice';

const { getOrders, getOrder, changeOrderStatus } = workOrdersApi.endpoints;
const order = buildOrder();

function signedInStore(user = tech, token?: string) {
  const store = setupStore();
  store.dispatch(sessionStarted(sessionOf(user, token)));
  return store;
}

describe('sesión guardada', () => {
  it('se recupera completa al recargar', () => {
    signedInStore();
    expect(setupStore().getState().auth).toMatchObject({ accessToken: 'token-1', user: tech });
  });

  it.each(['{roto', '{}', JSON.stringify({ access_token: 'x' })])(
    'se descarta si lo guardado está dañado: %s',
    (stored) => {
      localStorage.setItem('session', stored);
      expect(setupStore().getState().auth.accessToken).toBeNull();
    },
  );

  it('al recargar conserva la página, el nombre y el rol', async () => {
    server.use(
      http.get(api('/orders/:id'), () => HttpResponse.json(order)),
      http.get(api('/orders/:id/history'), () => HttpResponse.json([])),
    );
    saveSession(sessionOf(admin));
    renderApp(`/orders/${order.id}`);
    expect(await screen.findByRole('heading', { name: 'Dell Latitude 5420' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: `Tu cuenta: ${admin.fullName}` }));
    expect(screen.getByText('Administrador')).toBeInTheDocument();
  });
});

describe('fin de la sesión', () => {
  it('termina con un 401 UNAUTHORIZED y borra los datos', async () => {
    server.use(http.get(api('/orders/1'), () => HttpResponse.json(buildOrder({ id: '1' }))));
    const store = signedInStore();
    await store.dispatch(getOrder.initiate('1'));

    server.use(http.get(api('/orders'), () => apiFailure(401, 'UNAUTHORIZED')));
    await store.dispatch(getOrders.initiate({}));

    expect(store.getState().auth).toEqual({ accessToken: null, user: null, expired: true });
    expect(localStorage.getItem('session')).toBeNull();
    expect(getOrder.select('1')(store.getState()).data).toBeUndefined();
  });

  it('no termina por la respuesta tardía de una sesión anterior', async () => {
    const store = signedInStore();
    server.use(
      http.get(api('/orders'), () => {
        store.dispatch(sessionStarted(sessionOf(tech, 'token-2')));
        return apiFailure(401, 'UNAUTHORIZED');
      }),
    );
    await store.dispatch(getOrders.initiate({}));
    expect(store.getState().auth.accessToken).toBe('token-2');
  });

  it('con varios pedidos rechazados a la vez, avisa una sola vez', async () => {
    server.use(
      http.get(api('/orders/:id'), () => apiFailure(401, 'UNAUTHORIZED')),
      http.get(api('/orders/:id/history'), () => apiFailure(401, 'UNAUTHORIZED')),
    );
    renderApp(`/orders/${order.id}`, tech);
    expect(await screen.findAllByText(/Tu sesión terminó/)).toHaveLength(1);
  });

  it('al salir borra lo guardado, y otra cuenta vuelve a pedir los datos', async () => {
    const tokens: (string | null)[] = [];
    server.use(
      http.get(api('/orders/:id'), ({ request }) => {
        tokens.push(request.headers.get('Authorization'));
        return HttpResponse.json(order);
      }),
    );
    const store = signedInStore();
    await store.dispatch(getOrder.initiate(order.id));
    store.dispatch(logout());
    expect(localStorage.getItem('session')).toBeNull();
    expect(getOrder.select(order.id)(store.getState()).data).toBeUndefined();

    store.dispatch(sessionStarted(sessionOf(admin, 'token-2')));
    await store.dispatch(getOrder.initiate(order.id));
    expect(tokens).toEqual(['Bearer token-1', 'Bearer token-2']);
  });

  it('no guarda una respuesta que llega después de salir', async () => {
    const store = signedInStore();
    server.use(
      http.patch(api('/orders/:id/status'), () => {
        store.dispatch(logout());
        return HttpResponse.json(order);
      }),
    );
    await store.dispatch(
      changeOrderStatus.initiate({ id: order.id, data: { status: 'TESTEANDO', notes: 'Lista' } }),
    );
    // La caché se escribe un instante después de la respuesta.
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(getOrder.select(order.id)(store.getState()).data).toBeUndefined();
  });
});

describe('varias pestañas', () => {
  /** Lo que hace el navegador cuando otra pestaña cambia lo guardado. */
  const changeFromOtherTab = (change: () => void) =>
    act(() => {
      change();
      window.dispatchEvent(new StorageEvent('storage', { key: 'session' }));
    });

  it('salir en una cierra las demás', async () => {
    const { store } = renderApp('/users', admin);
    const stop = syncSessionAcrossTabs(store);
    changeFromOtherTab(() => localStorage.removeItem('session'));
    expect(await screen.findByLabelText(/Correo/)).toBeInTheDocument();
    expect(screen.queryByText(/Tu sesión terminó/)).not.toBeInTheDocument();
    stop();
  });

  it('si en otra ingresa otra cuenta, muestra lo de esa cuenta', async () => {
    const tokens: (string | null)[] = [];
    server.use(
      http.get(api('/orders'), ({ request }) => {
        tokens.push(request.headers.get('Authorization'));
        return HttpResponse.json({ items: [order], total: 1, page: 1, limit: 20 });
      }),
    );
    const { store } = renderApp('/orders', tech);
    const stop = syncSessionAcrossTabs(store);
    await screen.findByText('128');
    changeFromOtherTab(() => saveSession(sessionOf(admin, 'token-2')));

    expect(await screen.findByRole('heading', { name: 'Órdenes' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: `Tu cuenta: ${admin.fullName}` })).toBeVisible();
    await waitFor(() => expect(tokens).toContain('Bearer token-2'));
    await screen.findByText('128');
    stop();
  });
});
