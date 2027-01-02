import { useParams } from 'react-router-dom';
import { Box, Skeleton, Typography } from '@mui/material';
import { useAppSelector } from '../../../app/hooks';
import { DataState, type QueryState } from '../../../components/Feedback/DataState';
import { MessagePage } from '../../../components/Feedback/MessagePage';
import { useTranslation } from '../../../i18n/useTranslation';
import { isApiError } from '../../../services/apiError';
import { useFormat } from '../../../utils/useFormat';
import { useGetOrderHistoryQuery, useGetOrderQuery } from '../api/workOrdersApi';
import { AddPartForm } from '../components/AddPartForm';
import { ChangeStatusForm } from '../components/ChangeStatusForm';
import { OrderAmount } from '../components/OrderAmount';
import { OrderHeader } from '../components/OrderHeader';
import { OrderInfo } from '../components/OrderInfo';
import { OrderProgress } from '../components/OrderProgress';
import { canChangeParts, canModifyOrder, NEXT_STATUSES } from '../domain/orderRules';
import type { OrderDetail, OrderHistoryEntry } from '../types';

/** `INVALID_ID`: lo que figura en la dirección ni siquiera es un id. */
const NOT_FOUND_CODES = ['ORDER_NOT_FOUND', 'INVALID_ID'];

export function OrderDetailsPage() {
  const { id = '' } = useParams<{ id: string }>();
  const t = useTranslation('orders');
  const order = useGetOrderQuery(id);
  // Se pide junto con la orden, sin esperarla.
  const history = useGetOrderHistoryQuery(id);

  if (isApiError(order.error) && NOT_FOUND_CODES.includes(order.error.code)) {
    return (
      <MessagePage
        title={t.notFoundTitle}
        description={t.notFoundDescription}
        link={{ to: '/orders', label: t.goToOrders }}
      />
    );
  }
  return (
    <DataState query={order} skeleton={<OrderSkeleton />}>
      {(data) => <OrderDetails order={data} history={history} />}
    </DataState>
  );
}

const TWO_COLUMNS = {
  display: 'grid',
  gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
  alignItems: 'start',
  gap: { xs: 5, lg: 9 },
} as const;

interface OrderDetailsProps {
  order: OrderDetail;
  history: QueryState<OrderHistoryEntry[]>;
}

function OrderDetails({ order, history }: OrderDetailsProps) {
  const user = useAppSelector((state) => state.auth.user);
  const t = useTranslation('orders');
  const common = useTranslation('common');
  const format = useFormat();

  const canModify = canModifyOrder(user, order);
  const partsEnabled = canModify && canChangeParts(order.status);

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 5 }}>
      <OrderHeader order={order} readOnly={!canModify} />

      {order.status === 'CANCELADO' ? (
        <section>
          <Typography variant="h3" component="h2" sx={{ mb: 1 }}>
            {t.cancelledTitle}
          </Typography>
          <Typography variant="lead" sx={{ overflowWrap: 'anywhere' }}>
            {t.cancellationReason}: {order.cancellationReason || common.noData}
          </Typography>
        </section>
      ) : (
        <OrderProgress status={order.status} />
      )}

      <Box sx={TWO_COLUMNS}>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 4 }}>
          <OrderInfo order={order} />
          {canModify && NEXT_STATUSES[order.status].length > 0 && (
            // La clave reinicia el formulario cuando cambia el estado.
            <ChangeStatusForm key={order.status} order={order} />
          )}
        </Box>
        <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 4 }}>
          <OrderAmount order={order} canRemoveParts={partsEnabled} />
          {partsEnabled && <AddPartForm orderId={order.id} />}
        </Box>
      </Box>

      <section>
        <Typography variant="h3" component="h2" sx={{ mb: 2 }}>
          {t.historyTitle}
        </Typography>
        <DataState query={history}>
          {(entries) =>
            entries.map((entry) => (
              <Box key={entry.id} sx={{ mb: 2 }}>
                <Typography variant="caption" color="textSecondary">
                  {format.dateTime(entry.createdAt)} · {t.status[entry.newStatus]}
                </Typography>
                <Typography variant="body2">{entry.notes}</Typography>
              </Box>
            ))
          }
        </DataState>
      </section>
    </Box>
  );
}

function OrderSkeleton() {
  return (
    <>
      <Skeleton variant="rectangular" width={180} height={96} sx={{ mb: 2.5 }} />
      <Skeleton variant="rectangular" height={44} sx={{ maxWidth: 420, mb: 5 }} />
      <Skeleton variant="rectangular" height={32} sx={{ mb: 5 }} />
      <Box sx={TWO_COLUMNS}>
        <Skeleton variant="rectangular" height={260} />
        <Skeleton variant="rectangular" height={260} />
      </Box>
    </>
  );
}
