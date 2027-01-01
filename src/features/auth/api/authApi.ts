import { baseApi } from '../../../services/baseApi';
import { sessionStarted } from '../slice/authSlice';
import type { LoginRequest, LoginResponse } from '../types';

const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Responde apenas arranca el servidor, sin esperar a la base. */
    getHealth: build.query<{ status: string }, void>({
      query: () => ({ url: '/health' }),
    }),
    login: build.mutation<LoginResponse, LoginRequest>({
      query: (data) => ({ url: '/auth/login', method: 'POST', data }),
      async onQueryStarted(_credentials, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(sessionStarted(data));
        } catch {
          // El formulario muestra el error de la mutación.
        }
      },
    }),
  }),
});

export const { useGetHealthQuery, useLoginMutation } = authApi;
