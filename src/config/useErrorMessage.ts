import { useAppSelector } from '../app/hooks';
import { isApiError, NETWORK_ERROR } from '../services/apiError';
import { uiDictionaries } from './i18nDictionaries';

/** Devuelve una función que convierte cualquier error de RTK Query en un texto visible. */
export function useErrorMessage() {
  const language = useAppSelector((state) => state.ui.language);
  const t = uiDictionaries[language].errors;

  return (error: unknown): string => {
    if (!isApiError(error)) return t.unexpected;
    if (error.code === NETWORK_ERROR) return t.network;
    const message = error.message || t.unexpected;
    return error.status !== null && error.status >= 500 && error.requestId
      ? `${message} ${t.reference}: ${error.requestId}`
      : message;
  };
}
