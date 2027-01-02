import { baseApi } from '../../../services/baseApi';
import type { Page } from '../../../services/types';
import type { InventoryItem, InventoryQuery } from '../types';

export const inventoryApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    /** Ordenados por SKU. */
    getInventory: build.query<Page<InventoryItem>, InventoryQuery>({
      query: (params) => ({ url: '/inventory', params }),
      providesTags: ['InventoryItem'],
    }),
    /** También si está retirado. */
    getInventoryItem: build.query<InventoryItem, string>({
      query: (id) => ({ url: `/inventory/${id}` }),
      providesTags: ['InventoryItem'],
    }),
  }),
});

export const { useGetInventoryQuery, useGetInventoryItemQuery } = inventoryApi;
