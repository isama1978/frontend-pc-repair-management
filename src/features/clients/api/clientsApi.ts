import { baseApi } from '../../../services/baseApi';
import type { Page } from '../../../services/types';
import type { Client, ClientSearchQuery, ClientsQuery, CreateClientRequest } from '../types';

export const clientsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Ordenados por nombre. */
    getClients: build.query<Page<Client>, ClientsQuery>({
      query: (params) => ({ url: '/clients', params }),
      providesTags: [{ type: 'Client', id: 'LIST' }],
    }),
    /**
     * La API no combina nombre y DNI: se piden los dos y se responde una sola página,
     * para que no se vea un "sin resultados" mientras falta una de las respuestas.
     */
    searchClients: build.query<Page<Client>, ClientSearchQuery>({
      queryFn: async ({ search, page, limit }, _api, _options, request) => {
        const [named, byDni] = await Promise.all([
          request({ url: '/clients', params: { name: search, page, limit } }),
          search ? request({ url: '/clients', params: { dni: search } }) : undefined,
        ]);
        if (named.error) return { error: named.error };
        if (byDni?.error) return { error: byDni.error };

        const result = named.data as Page<Client>;
        const text = search.toLowerCase();
        // Si su nombre también coincide, ya está en la otra respuesta.
        const exact = ((byDni?.data as Page<Client> | undefined)?.items ?? []).filter(
          ({ fullname }) => !fullname.toLowerCase().includes(text),
        );
        return {
          data: {
            ...result,
            items: page === 1 ? [...exact, ...result.items] : result.items,
            total: result.total + exact.length,
          },
        };
      },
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

export const {
  useGetClientsQuery,
  useSearchClientsQuery,
  useGetClientQuery,
  useCreateClientMutation,
} = clientsApi;
