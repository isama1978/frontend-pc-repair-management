import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { API_BASE_URL } from '../config/environment';
import type { ApiErrorDetail } from '../services/apiError';

export const api = (path: string) => `${API_BASE_URL}${path}`;

/** Cada test agrega sus respuestas con `server.use(...)`. El ingreso siempre llama a `/health`. */
export const server = setupServer(
  http.get(api('/health'), () => HttpResponse.json({ status: 'ok' })),
);

/** Responde un error con el formato del backend. */
export const apiFailure = (
  statusCode: number,
  code: string,
  message = 'Mensaje de la API',
  details: ApiErrorDetail[] = [],
) =>
  HttpResponse.json(
    { statusCode, code, message, details, timestamp: '2027-01-01T12:00:00.000Z' },
    { status: statusCode, headers: { 'X-Request-Id': 'req-1' } },
  );
