import { PagedSection } from '../../../components/Page/PagedSection';
import { useTranslation } from '../../../i18n/useTranslation';
import { useUrlParams } from '../../../utils/useUrlParams';
import { useGetOrdersQuery } from '../../work-orders/api/workOrdersApi';
import { OrderList } from '../../work-orders/components/OrderList';

const PAGE_SIZE = 20;

/** Sus reparaciones, de cualquier técnico. La API las busca por DNI, que es único. */
export function ClientOrders({ dni }: { dni: string }) {
  const t = useTranslation('clients');
  const { page } = useUrlParams();
  const orders = useGetOrdersQuery({ dni, page, limit: PAGE_SIZE });
  return (
    <PagedSection title={t.orders} query={orders} empty={t.noOrders}>
      {(items) => <OrderList orders={items} hideClient />}
    </PagedSection>
  );
}
