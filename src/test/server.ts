import { HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { API_BASE_URL } from '../config/environment';
import type { ApiErrorDetail } from '../services/apiError';

/** Cada test agrega sus respuestas con `server.use(...)`. */
export const server = setupServer();

export const api = (path: string) => `${API_BASE_URL}${path}`;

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
