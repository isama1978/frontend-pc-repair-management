import { useRef } from 'react';
import { Box, Typography } from '@mui/material';
import { DataState } from '../../../components/Feedback/DataState';
import { EmptyState } from '../../../components/Feedback/EmptyState';
import { Pagination } from '../../../components/Page/Pagination';
import { useTranslation } from '../../../i18n/useTranslation';
import { useUrlParams } from '../../../utils/useUrlParams';
import { useGetOrdersQuery } from '../../work-orders/api/workOrdersApi';
import { OrderList } from '../../work-orders/components/OrderList';

const PAGE_SIZE = 20;

/** Sus reparaciones, de cualquier técnico. La API las busca por DNI, que es único. */
export function ClientOrders({ dni }: { dni: string }) {
  const t = useTranslation('clients');
  // La lista está al final: al pasar de página no hay que volver arriba de todo.
  const { page, setPage } = useUrlParams({ preventScrollReset: true });
  const orders = useGetOrdersQuery({ dni, page, limit: PAGE_SIZE });
  const title = useRef<HTMLHeadingElement>(null);

  const changePage = (value: number) => {
    setPage(value);
    title.current?.scrollIntoView?.();
  };

  return (
    <section>
      <Typography ref={title} variant="h3" component="h2" sx={{ mb: 2, scrollMarginTop: 16 }}>
        {t.orders}
      </Typography>
      <DataState
        query={orders}
        isEmpty={({ items }) => items.length === 0}
        empty={
          orders.data?.total ? (
            <EmptyState text={t.emptyOrdersPage} label={t.firstPage} action={() => changePage(1)} />
          ) : (
            <EmptyState text={t.noOrders} />
          )
        }
      >
        {({ items, limit, total, page: shownPage }) => (
          <Box aria-busy={orders.isFetching} sx={{ opacity: orders.isFetching ? 0.6 : 1 }}>
            <OrderList orders={items} hideClient />
            <Pagination page={shownPage} limit={limit} total={total} onChange={changePage} />
          </Box>
        )}
      </DataState>
    </section>
  );
}
