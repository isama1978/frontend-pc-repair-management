import { useTranslation } from '../i18n/useTranslation';
import { isApiError, NETWORK_ERROR } from '../services/apiError';

/** Devuelve una función que convierte cualquier error de RTK Query en un texto visible. */
export function useErrorMessage() {
  const t = useTranslation('errors');

  return (error: unknown): string => {
    if (!isApiError(error)) return t.unexpected;
    if (error.code === NETWORK_ERROR) return t.network;
    const message = error.message || t.unexpected;
    return error.status !== null && error.status >= 500 && error.requestId
      ? `${message} ${t.reference}: ${error.requestId}`
      : message;
  };
}
