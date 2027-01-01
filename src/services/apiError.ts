import axios from 'axios';
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';

export interface ApiErrorDetail {
  field: string;
  message: string;
}

/** Forma única de todo error, haya respondido la API o no. */
export interface ApiError {
  /** null si no hubo respuesta. */
  status: number | null;
  /** Estable: la lógica se decide con este valor, nunca con `message`. */
  code: string;
  /** Ya traducido por la API. Vacío si no hubo respuesta. */
  message: string;
  details: ApiErrorDetail[];
  requestId: string | null;
}

/** Códigos propios del frontend, para los casos sin un error de la API. */
export const NETWORK_ERROR = 'NETWORK_ERROR';
export const UNEXPECTED_ERROR = 'UNEXPECTED_ERROR';

export function toApiError(error: unknown): ApiError {
  if (!axios.isAxiosError(error)) {
    return { status: null, code: UNEXPECTED_ERROR, message: '', details: [], requestId: null };
  }
  const { response } = error;
  if (!response) {
    return { status: null, code: NETWORK_ERROR, message: '', details: [], requestId: null };
  }

  // Un proxy puede responder HTML en lugar del formato de la API.
  const body: Partial<ApiError> =
    response.data && typeof response.data === 'object' ? response.data : {};
  const requestId: unknown = response.headers['x-request-id'];
  return {
    status: response.status,
    code: body.code ?? UNEXPECTED_ERROR,
    message: body.message ?? '',
    details: Array.isArray(body.details) ? body.details : [],
    requestId: typeof requestId === 'string' ? requestId : null,
  };
}

export function isApiError(error: unknown): error is ApiError {
  return (
    typeof error === 'object' && error !== null && 'code' in error && 'details' in error
  );
}

/**
 * Marca en el formulario los campos que rechazó la API.
 * `fieldByCode` asocia errores de negocio a un campo: `{ DNI_ALREADY_EXISTS: 'dni' }`.
 * Devuelve false si ningún campo corresponde: hay que mostrar el mensaje general.
 */
export function applyApiErrors<T extends FieldValues>(
  error: ApiError,
  fields: readonly Path<T>[],
  setError: UseFormSetError<T>,
  fieldByCode: Partial<Record<string, Path<T>>> = {},
): boolean {
  const marked = new Set<string>();
  const mark = (field: Path<T>, message: string) => {
    if (marked.has(field)) return;
    marked.add(field);
    setError(field, { type: 'server', message });
  };

  const fieldOfCode = fieldByCode[error.code];
  if (fieldOfCode) mark(fieldOfCode, error.message);
  for (const { field, message } of error.details) {
    const known = fields.find((name) => name === field);
    if (known) mark(known, message);
  }
  return marked.size > 0;
}
