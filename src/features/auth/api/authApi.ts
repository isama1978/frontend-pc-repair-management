import { baseApi } from '../../../services/baseApi';
import { sessionStarted } from '../slice/authSlice';
import type { LoginRequest, LoginResponse } from '../types';

const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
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

export const { useLoginMutation } = authApi;
