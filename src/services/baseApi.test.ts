import { http, HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { setupStore } from '../app/store';
import { sessionStarted } from '../features/auth/slice/authSlice';
import { workOrdersApi } from '../features/work-orders/api/workOrdersApi';
import { buildOrder, sessionOf, tech } from '../test/fixtures';
import { api, apiFailure, server } from '../test/server';
import { applyApiErrors, type ApiError } from './apiError';

const { getOrders, getOrder } = workOrdersApi.endpoints;
const emptyPage = { items: [], total: 0, page: 1, limit: 20 };

function signedInStore() {
  const store = setupStore();
  store.dispatch(sessionStarted(sessionOf(tech)));
  return store;
}

describe('pedidos', () => {
  it('envía el token y el idioma, y omite los filtros vacíos', async () => {
    let request: Request | undefined;
    server.use(
      http.get(api('/orders'), (info) => {
        request = info.request;
        return HttpResponse.json(emptyPage);
      }),
    );
    localStorage.setItem('lang', 'es');
    const store = signedInStore();
    await store.dispatch(getOrders.initiate({ page: 1, dni: '', status: undefined }));

    expect(request?.headers.get('Authorization')).toBe('Bearer token-1');
    expect(request?.headers.get('Accept-Language')).toBe('es');
    expect(new URL(request!.url).search).toBe('?page=1');
  });
});

describe('errores', () => {
  it('conserva el código, el mensaje y el identificador del pedido', async () => {
    server.use(http.get(api('/orders/1'), () => apiFailure(404, 'ORDER_NOT_FOUND', 'No existe')));
    const { error } = await signedInStore().dispatch(getOrder.initiate('1'));
    expect(error).toEqual({
      status: 404,
      code: 'ORDER_NOT_FOUND',
      message: 'No existe',
      details: [],
      requestId: 'req-1',
    });
  });

  it('contempla que el servidor no responda', async () => {
    server.use(http.get(api('/orders/1'), () => HttpResponse.error()));
    const { error } = await signedInStore().dispatch(getOrder.initiate('1'));
    expect(error).toMatchObject({ status: null, code: 'NETWORK_ERROR' });
  });

  it('marca cada campo una sola vez y avisa si ninguno corresponde', () => {
    const setError = vi.fn();
    const error: ApiError = {
      status: 400,
      code: 'VALIDATION_ERROR',
      message: 'Hay datos inválidos',
      details: [
        { field: 'dni', message: 'Es obligatorio' },
        { field: 'dni', message: 'Es corto' },
        { field: 'otro', message: 'No está en el formulario' },
      ],
      requestId: null,
    };
    expect(applyApiErrors<{ dni: string }>(error, ['dni'], setError)).toBe(true);
    expect(setError).toHaveBeenCalledOnce();
    expect(setError).toHaveBeenCalledWith('dni', { type: 'server', message: 'Es obligatorio' });

    const duplicated = { ...error, code: 'DNI_ALREADY_EXISTS', message: 'Repetido', details: [] };
    expect(applyApiErrors<{ dni: string }>(duplicated, ['dni'], setError)).toBe(false);
    expect(
      applyApiErrors<{ dni: string }>(duplicated, ['dni'], setError, { DNI_ALREADY_EXISTS: 'dni' }),
    ).toBe(true);
  });
});

describe('sesión', () => {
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
});
