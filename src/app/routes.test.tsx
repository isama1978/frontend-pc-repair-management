import { fireEvent, screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { admin, buildOrder, tech } from '../test/fixtures';
import { renderApp } from '../test/renderWithProviders';
import { api, apiFailure, server } from '../test/server';

const order = buildOrder();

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
    server.use(
      http.get(api('/users'), () =>
        HttpResponse.json({ items: [admin], total: 1, page: 1, limit: 20 }),
      ),
    );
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
  it('lleva a crear una orden, también si no hay ninguna', async () => {
    server.use(
      http.get(api('/orders'), () =>
        HttpResponse.json({ items: [], total: 0, page: 1, limit: 20 }),
      ),
    );
    renderApp('/orders', admin);
    expect(screen.getByRole('link', { name: 'Nueva orden' })).toHaveAttribute('href', '/orders/new');
    expect(await screen.findByRole('link', { name: 'Crear la primera orden' })).toHaveAttribute(
      'href',
      '/orders/new',
    );
  });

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
    expect(await screen.findByText('No tenés órdenes asignadas.')).toBeInTheDocument();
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

  it('vuelve al ingreso y avisa si la sesión terminó', async () => {
    server.use(http.get(api('/orders'), () => apiFailure(401, 'UNAUTHORIZED')));
    renderApp('/orders', tech);
    expect(await screen.findByText(/Tu sesión terminó/)).toBeInTheDocument();
  });
});
