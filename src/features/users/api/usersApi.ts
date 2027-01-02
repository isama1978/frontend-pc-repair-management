import { baseApi } from '../../../services/baseApi';
import type { Page } from '../../../services/types';
import type { User } from '../../auth/types';
import type { UsersQuery } from '../types';

/** Solo para administradores: a un técnico la API le responde 403. */
export const usersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Ordenados por nombre. */
    getUsers: build.query<Page<User>, UsersQuery>({
      query: (params) => ({ url: '/users', params }),
      providesTags: [{ type: 'User', id: 'LIST' }],
    }),
    getUser: build.query<User, string>({
      query: (id) => ({ url: `/users/${id}` }),
      providesTags: (_result, _error, id) => [{ type: 'User', id }],
    }),
  }),
});

export const { useGetUsersQuery, useGetUserQuery } = usersApi;
