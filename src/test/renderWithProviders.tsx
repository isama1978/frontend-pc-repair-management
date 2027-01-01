import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { setupStore } from '../app/store';
import { routes } from '../app/routes';
import { sessionStarted } from '../features/auth/slice/authSlice';
import type { User } from '../features/auth/types';
import { setLanguage } from '../features/ui/uiSlice';
import { sessionOf } from './fixtures';

/** Muestra la app completa en una ruta, con un store propio y la sesión indicada. */
export function renderApp(path: string, user?: User) {
  const store = setupStore();
  store.dispatch(setLanguage('es'));
  if (user) store.dispatch(sessionStarted(sessionOf(user)));
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>,
  );
  return { store, router };
}
