import { fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildOrder, sessionOf, tech } from '../../../test/fixtures';
import { renderApp } from '../../../test/renderWithProviders';
import { api, apiFailure, server } from '../../../test/server';

const order = buildOrder();

const submit = (email = tech.email, password = 'x') => {
  fireEvent.change(screen.getByLabelText(/Correo/), { target: { value: email } });
  fireEvent.change(screen.getByLabelText(/Contraseña/), { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: 'Iniciar sesión' }));
};

beforeEach(() => {
  server.use(
    http.post(api('/auth/login'), () => HttpResponse.json(sessionOf(tech))),
    http.get(api('/orders'), () =>
      HttpResponse.json({ items: [order], total: 1, page: 1, limit: 20 }),
    ),
    http.get(api('/orders/:id'), () => HttpResponse.json(order)),
    http.get(api('/orders/:id/history'), () => HttpResponse.json([])),
  );
});

describe('ingreso correcto', () => {
  it('lleva a las órdenes y acepta una contraseña corta', async () => {
    const { router } = renderApp('/login');
    submit();
    expect(await screen.findByText('128')).toBeInTheDocument();
    expect(screen.getByText('$ 130')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/orders');
  });

  it('lleva a la página que se quería abrir, con sus filtros', async () => {
    const { router } = renderApp(`/orders/${order.id}?desde=correo`);
    expect(router.state.location.pathname).toBe('/login');
    submit();
    expect(await screen.findByRole('heading', { name: 'Dell Latitude 5420' })).toBeInTheDocument();
    expect(router.state.location).toMatchObject({
      pathname: `/orders/${order.id}`,
      search: '?desde=correo',
    });
  });

  it('después de que la sesión termina sola, vuelve a donde estaba', async () => {
    server.use(http.get(api('/orders/:id'), () => apiFailure(401, 'UNAUTHORIZED'), { once: true }));
    renderApp(`/orders/${order.id}`, tech);
    expect(await screen.findByText(/Tu sesión terminó/)).toBeInTheDocument();
    submit();
    expect(await screen.findByRole('heading', { name: 'Dell Latitude 5420' })).toBeInTheDocument();
  });

  it('después de cerrar la sesión, empieza en el inicio', async () => {
    const { router } = renderApp(`/orders/${order.id}`, tech);
    await screen.findByRole('heading', { name: 'Dell Latitude 5420' });
    fireEvent.click(screen.getByRole('button', { name: /Tu cuenta/ }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Cerrar sesión' }));
    await screen.findByLabelText(/Correo/);
    submit();
    await waitFor(() => expect(router.state.location.pathname).toBe('/orders'));
  });
});

describe('ingreso rechazado', () => {
  it.each([
    [401, 'INVALID_CREDENTIALS', 'El correo o la contraseña son incorrectos.'],
    [429, 'TOO_MANY_LOGIN_ATTEMPTS', 'Demasiados intentos. Probá de nuevo en 15 minutos.'],
  ])('%i muestra el mensaje de la API y no reintenta', async (status, code, message) => {
    let attempts = 0;
    server.use(
      http.post(api('/auth/login'), () => {
        attempts += 1;
        return apiFailure(status, code, message);
      }),
    );
    const { store } = renderApp('/login');
    submit();
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    // No señala un campo: no se debe saber cuál de los dos datos falló.
    expect(screen.getByLabelText(/Correo/)).toBeValid();
    expect(screen.getByLabelText(/Contraseña/)).toBeValid();
    expect(store.getState().auth.expired).toBe(false);
    expect(attempts).toBe(1);
  });

  it('no envía un correo inválido ni una contraseña vacía', async () => {
    let attempts = 0;
    server.use(
      http.post(api('/auth/login'), () => {
        attempts += 1;
        return HttpResponse.json(sessionOf(tech));
      }),
    );
    renderApp('/login');
    submit('sin-arroba', '');
    expect(await screen.findByText('Ingresá un correo electrónico válido.')).toBeInTheDocument();
    expect(screen.getByText('Ingresá tu contraseña.')).toBeInTheDocument();
    expect(attempts).toBe(0);
  });
});

describe('arranque del servidor', () => {
  it('llama una sola vez a /health, sin mostrar nada si falla', async () => {
    let calls = 0;
    server.use(
      http.get(api('/health'), () => {
        calls += 1;
        return HttpResponse.error();
      }),
    );
    renderApp('/login');
    await waitFor(() => expect(calls).toBe(1));
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(calls).toBe(1);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('avisa si demora', async () => {
    let respond = () => {};
    const wait = new Promise<void>((resolve) => (respond = resolve));
    server.use(
      http.get(api('/health'), async () => {
        await wait;
        return HttpResponse.json({ status: 'ok' });
      }),
    );
    renderApp('/login');
    expect(await screen.findByText(/El servidor está demorando/)).toBeInTheDocument();
    respond();
    await waitFor(() =>
      expect(screen.queryByText(/El servidor está demorando/)).not.toBeInTheDocument(),
    );
  });
});
