import { isApiError } from '../../../services/apiError';
import { baseApi } from '../../../services/baseApi';
import type { Page } from '../../../services/types';
import type {
  CreateInventoryItemRequest,
  InventoryItem,
  InventoryQuery,
  MovementsQuery,
  StockMovement,
  UpdateInventoryItemRequest,
} from '../types';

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

    createInventoryItem: build.mutation<InventoryItem, CreateInventoryItemRequest>({
      query: (data) => ({ url: '/inventory', method: 'POST', data }),
      // El stock inicial queda como movimiento.
      invalidatesTags: (_result, error) => (error ? [] : ['InventoryItem', 'StockMovement']),
    }),
    updateInventoryItem: build.mutation<
      InventoryItem,
      { id: string; data: UpdateInventoryItemRequest }
    >({
      query: ({ id, data }) => ({ url: `/inventory/${id}`, method: 'PATCH', data }),
      onQueryStarted: async ({ id }, { dispatch, queryFulfilled }) => {
        try {
          const { data } = await queryFulfilled;
          dispatch(inventoryApi.util.updateQueryData('getInventoryItem', id, () => data));
        } catch {
          // La pantalla muestra el error de la mutación.
        }
      },
      invalidatesTags: (_result, error) => (error ? [] : ['InventoryItem']),
    }),
  }),
});

export const {
  useGetInventoryQuery,
  useGetInventoryItemQuery,
  useGetStockMovementsQuery,
  useCreateInventoryItemMutation,
  useUpdateInventoryItemMutation,
} = inventoryApi;
