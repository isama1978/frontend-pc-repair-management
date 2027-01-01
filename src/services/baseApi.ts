import { createApi, type BaseQueryFn } from '@reduxjs/toolkit/query/react';
import type { RootState } from '../app/store';
import { sessionExpired } from '../features/auth/slice/authSlice';
import { apiClient } from './apiClient';
import { toApiError, type ApiError } from './apiError';

interface ApiRequest {
  url: string;
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  data?: unknown;
  params?: object;
}

/** La API rechaza los filtros vacíos (`?status=`): hay que omitirlos. */
function omitEmpty(params: object = {}) {
  return Object.fromEntries(
    Object.entries(params).filter(
      ([, value]) => value !== undefined && value !== null && value !== '',
    ),
  );
}

const axiosBaseQuery: BaseQueryFn<ApiRequest, unknown, ApiError> = async (
  { url, method = 'GET', data, params },
  { getState, dispatch, signal },
) => {
  const { auth, ui } = getState() as RootState;
  const token = auth.accessToken;

  try {
    const response = await apiClient.request({
      url,
      method,
      data,
      params: omitEmpty(params),
      signal,
      headers: {
        'Accept-Language': ui.language,
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    });
    return { data: response.data };
  } catch (cause) {
    const error = toApiError(cause);
    // Se compara el token para que la respuesta tardía de una sesión anterior
    // no cierre la actual, y para avisar una sola vez si fallan varios pedidos.
    const isCurrentSession =
      token !== null && token === (getState() as RootState).auth.accessToken;
    if (error.code === 'UNAUTHORIZED' && isCurrentSession) {
      dispatch(sessionExpired());
    }
    return { error };
  }
};

/** Cada funcionalidad agrega sus endpoints con `baseApi.injectEndpoints`. */
export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: axiosBaseQuery,
  tagTypes: ['Order', 'OrderHistory', 'Client', 'InventoryItem', 'StockMovement', 'User'],
  // Varias personas trabajan a la vez: se muestra lo guardado y se vuelve a consultar.
  refetchOnMountOrArgChange: true,
  endpoints: () => ({}),
});
