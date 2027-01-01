import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { server } from './server';

// El segundo que da por defecto no alcanza en una máquina ocupada.
configure({ asyncUtilTimeout: 5000 });

// Un pedido sin simular es un error del test: nunca debe salir a la red.
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  localStorage.clear();
});
afterAll(() => server.close());
