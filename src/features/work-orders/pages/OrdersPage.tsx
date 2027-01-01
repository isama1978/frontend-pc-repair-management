import { Box, Button, Typography } from '@mui/material';
import { DataState } from '../../../components/Feedback/DataState';
import { PageHeader } from '../../../components/Page/PageHeader';
import { Pagination } from '../../../components/Page/Pagination';
import { useTranslation } from '../../../i18n/useTranslation';
import { useGetOrdersQuery } from '../api/workOrdersApi';
import { OrderFilters } from '../components/OrderFilters';
import { OrderList } from '../components/OrderList';
import { useOrderFilters } from './useOrderFilters';

export function OrdersPage() {
  const t = useTranslation('orders');
  const { query, setPage, ...controls } = useOrderFilters();
  const orders = useGetOrdersQuery(query);

  const { filters, setView } = controls;
  const hasFilters = !!(
    filters.technicianId ||
    filters.status ||
    filters.from ||
    filters.to ||
    filters.search
  );

  /** Una lista vacía tiene varias causas, y cada una, su salida. */
  const emptyState = (total: number) => {
    if (total > 0) return { text: t.emptyPage, label: t.firstPage, action: () => setPage(1) };
    // "Quitar filtros" ya está a la vista, junto a los filtros.
    if (hasFilters) return { text: t.noMatches };
    if (filters.view === 'mine') {
      return { text: t.noneAssigned, label: t.viewAllOrders, action: () => setView('all') };
    }
    return { text: t.noOrders };
  };

  return (
    <>
      <PageHeader title={t.allOrdersTitle} />
      <OrderFilters {...controls} />
      <DataState
        query={orders}
        isEmpty={({ items }) => items.length === 0}
        empty={<EmptyOrders {...emptyState(orders.data?.total ?? 0)} />}
      >
        {({ items, page, limit, total }) => (
          <Box aria-busy={orders.isFetching} sx={{ opacity: orders.isFetching ? 0.6 : 1 }}>
            <OrderList orders={items} />
            <Pagination page={page} limit={limit} total={total} onChange={setPage} />
          </Box>
        )}
      </DataState>
    </>
  );
}

interface EmptyOrdersProps {
  text: string;
  label?: string;
  action?: () => void;
}

function EmptyOrders({ text, label, action }: EmptyOrdersProps) {
  return (
    <div role="status">
      <Typography variant="lead" sx={{ mb: 2 }}>
        {text}
      </Typography>
      {action && (
        <Button variant="outlined" onClick={action}>
          {label}
        </Button>
      )}
    </div>
  );
}
