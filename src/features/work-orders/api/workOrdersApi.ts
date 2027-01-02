import type { AppDispatch } from '../../../app/store';
import { isApiError, type ApiError } from '../../../services/apiError';
import { baseApi } from '../../../services/baseApi';
import type { Page } from '../../../services/types';
import type {
  AddPartRequest,
  CancelOrderRequest,
  ChangeStatusRequest,
  CreateOrderRequest,
  DeliverOrderRequest,
  Order,
  OrderDetail,
  OrderHistoryEntry,
  OrdersQuery,
  UpdateOrderRequest,
} from '../types';

interface OnOrder<T> {
  id: string;
  data: T;
}

/** Lo que se ve en pantalla ya no coincide con la orden: la cambió otra persona. */
const STALE_ORDER_CODES = [
  'INVALID_STATUS_TRANSITION',
  'CANNOT_CHANGE_PARTS_IN_STATUS',
  'CANNOT_UPDATE_DELIVERED_ORDER',
  'CANNOT_UPDATE_CANCELLED_ORDER',
  'ORDER_PART_NOT_FOUND',
  'ORDER_NOT_ASSIGNED_TO_USER',
];

/** Al recibir este error, la orden y su historial se vuelven a pedir solos. */
export const isOutdatedOrder = (error: unknown) =>
  isApiError(error) && STALE_ORDER_CODES.includes(error.code);

/** El detalle no se invalida: se actualiza con la respuesta (`saveDetail`). */
const orderChanged = (_result: unknown, error: ApiError | undefined, { id }: { id: string }) => {
  if (error) {
    return isOutdatedOrder(error)
      ? [{ type: 'Order' as const, id }, { type: 'OrderHistory' as const, id }]
      : [];
  }
  return [{ type: 'Order' as const, id: 'LIST' }, { type: 'OrderHistory' as const, id }];
};

const orderAndStockChanged = (
  result: unknown,
  error: ApiError | undefined,
  arg: { id: string },
) => [
  ...orderChanged(result, error, arg),
  // También si falla: un INSUFFICIENT_STOCK indica que el stock visible es viejo.
  'InventoryItem' as const,
  'StockMovement' as const,
];

export const workOrdersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getOrders: build.query<Page<Order>, OrdersQuery>({
      query: (params) => ({ url: '/orders', params }),
      providesTags: [{ type: 'Order', id: 'LIST' }],
    }),
    getOrder: build.query<OrderDetail, string>({
      query: (id) => ({ url: `/orders/${id}` }),
      providesTags: (_result, _error, id) => [{ type: 'Order', id }],
    }),
    getOrderHistory: build.query<OrderHistoryEntry[], string>({
      query: (id) => ({ url: `/orders/${id}/history` }),
      providesTags: (_result, _error, id) => [{ type: 'OrderHistory', id }],
    }),

    createOrder: build.mutation<OrderDetail, CreateOrderRequest>({
      query: (data) => ({ url: '/orders', method: 'POST', data }),
      invalidatesTags: (_result, error) => (error ? [] : [{ type: 'Order', id: 'LIST' }]),
    }),
    updateOrder: build.mutation<OrderDetail, OnOrder<UpdateOrderRequest>>({
      query: ({ id, data }) => ({ url: `/orders/${id}`, method: 'PATCH', data }),
      onQueryStarted: saveDetail,
      invalidatesTags: orderChanged,
    }),
    changeOrderStatus: build.mutation<OrderDetail, OnOrder<ChangeStatusRequest>>({
      query: ({ id, data }) => ({ url: `/orders/${id}/status`, method: 'PATCH', data }),
      onQueryStarted: saveDetail,
      invalidatesTags: orderChanged,
    }),
    deliverOrder: build.mutation<OrderDetail, OnOrder<DeliverOrderRequest>>({
      query: ({ id, data }) => ({ url: `/orders/${id}/deliver`, method: 'PATCH', data }),
      onQueryStarted: saveDetail,
      invalidatesTags: orderChanged,
    }),
    cancelOrder: build.mutation<OrderDetail, OnOrder<CancelOrderRequest>>({
      query: ({ id, data }) => ({ url: `/orders/${id}/cancel`, method: 'PATCH', data }),
      onQueryStarted: saveDetail,
      invalidatesTags: orderAndStockChanged,
    }),
    addOrderPart: build.mutation<OrderDetail, OnOrder<AddPartRequest>>({
      query: ({ id, data }) => ({ url: `/orders/${id}/parts`, method: 'POST', data }),
      onQueryStarted: saveDetail,
      invalidatesTags: orderAndStockChanged,
    }),
    /** `orderPartId` es `parts[].id`, no `parts[].partId`. */
    removeOrderPart: build.mutation<OrderDetail, { id: string; orderPartId: string }>({
      query: ({ id, orderPartId }) => ({
        url: `/orders/${id}/parts/${orderPartId}`,
        method: 'DELETE',
      }),
      onQueryStarted: saveDetail,
      invalidatesTags: orderAndStockChanged,
    }),
  }),
});

/** Toda operación devuelve la orden completa: no hace falta volver a pedirla. */
async function saveDetail(
  { id }: { id: string },
  {
    dispatch,
    queryFulfilled,
  }: {
    dispatch: AppDispatch;
    queryFulfilled: Promise<{ data: OrderDetail }>;
  },
): Promise<void> {
  try {
    const { data } = await queryFulfilled;
    dispatch(workOrdersApi.util.updateQueryData('getOrder', id, () => data));
  } catch {
    // La pantalla muestra el error de la mutación.
  }
}

export const {
  useGetOrdersQuery,
  useGetOrderQuery,
  useGetOrderHistoryQuery,
  useCreateOrderMutation,
  useUpdateOrderMutation,
  useChangeOrderStatusMutation,
  useDeliverOrderMutation,
  useCancelOrderMutation,
  useAddOrderPartMutation,
  useRemoveOrderPartMutation,
} = workOrdersApi;
