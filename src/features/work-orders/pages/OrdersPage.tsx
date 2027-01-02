import { Link } from 'react-router-dom';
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
    return { text: t.noOrders, label: t.createFirst, to: '/orders/new' };
  };

  return (
    <>
      <PageHeader
        title={t.allOrdersTitle}
        actions={
          <Button component={Link} to="/orders/new" variant="contained">
            {t.newOrder}
          </Button>
        }
      />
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
  /** En lugar de la acción, una pantalla. */
  to?: string;
}

function EmptyOrders({ text, label, action, to }: EmptyOrdersProps) {
  return (
    <div role="status">
      <Typography variant="lead" sx={{ mb: 2 }}>
        {text}
      </Typography>
      {to && (
        <Button component={Link} to={to} variant="outlined">
          {label}
        </Button>
      )}
      {action && (
        <Button variant="outlined" onClick={action}>
          {label}
        </Button>
      )}
    </div>
  );
}
