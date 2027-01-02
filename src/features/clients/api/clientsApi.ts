import { baseApi } from '../../../services/baseApi';
import type { Page } from '../../../services/types';
import type { Client, ClientsQuery, CreateClientRequest } from '../types';

export const clientsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Ordenados por nombre. */
    getClients: build.query<Page<Client>, ClientsQuery>({
      query: (params) => ({ url: '/clients', params }),
      providesTags: [{ type: 'Client', id: 'LIST' }],
    }),
    getClient: build.query<Client, string>({
      query: (id) => ({ url: `/clients/${id}` }),
      providesTags: (_result, _error, id) => [{ type: 'Client', id }],
    }),
    createClient: build.mutation<Client, CreateClientRequest>({
      query: (data) => ({ url: '/clients', method: 'POST', data }),
      invalidatesTags: (_result, error) => (error ? [] : [{ type: 'Client', id: 'LIST' }]),
    }),
  }),
});

export const { useGetClientsQuery, useGetClientQuery, useCreateClientMutation } = clientsApi;
