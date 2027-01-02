import { isApiError } from '../../../services/apiError';
import { baseApi } from '../../../services/baseApi';
import type { Page } from '../../../services/types';
import type { InventoryItem, InventoryQuery, MovementsQuery, StockMovement } from '../types';

/** `INVALID_ID`: lo que figura en la dirección ni siquiera es un id. */
export const isItemMissing = (error: unknown) =>
  isApiError(error) && ['ITEM_NOT_FOUND', 'INVALID_ID'].includes(error.code);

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
    /** Lo más reciente primero. */
    getStockMovements: build.query<Page<StockMovement>, MovementsQuery>({
      query: (params) => ({ url: '/inventory/movements', params }),
      providesTags: ['StockMovement'],
    }),
  }),
});

export const { useGetInventoryQuery, useGetInventoryItemQuery, useGetStockMovementsQuery } =
  inventoryApi;
