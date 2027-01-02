import { useParams } from 'react-router-dom';
import { Box, Skeleton, Typography } from '@mui/material';
import { DataState } from '../../../components/Feedback/DataState';
import { MessagePage } from '../../../components/Feedback/MessagePage';
import { FactList } from '../../../components/Page/FactList';
import { useTranslation } from '../../../i18n/useTranslation';
import { useFormat } from '../../../utils/useFormat';
import { isItemMissing, useGetInventoryItemQuery } from '../api/inventoryApi';
import { PartMovements } from '../components/PartMovements';
import { StockNotice } from '../components/StockNotice';
import type { InventoryItem } from '../types';

export function PartDetailsPage() {
  const { id = '' } = useParams<{ id: string }>();
  const t = useTranslation('inventory');
  const part = useGetInventoryItemQuery(id);

  if (isItemMissing(part.error)) {
    return (
      <MessagePage
        title={t.notFoundTitle}
        description={t.notFoundDescription}
        link={{ to: '/inventory', label: t.goToInventory }}
      />
    );
  }
  return (
    <DataState query={{ ...part, data: part.currentData }} skeleton={<PartSkeleton />}>
      {(data) => <PartDetails part={data} />}
    </DataState>
  );
}

function PartDetails({ part }: { part: InventoryItem }) {
  const t = useTranslation('inventory');
  const format = useFormat();
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 5 }}>
      <div>
        <Typography variant="h2" component="h1" sx={{ overflowWrap: 'anywhere' }}>
          {part.nameKey}
        </Typography>
        {!part.isActive && (
          <Typography variant="lead" color="textSecondary" sx={{ mt: 0.75 }}>
            {t.retiredNotice}
          </Typography>
        )}
      </div>
      <FactList
        columns={{ xs: 'repeat(2, minmax(0, 1fr))', md: 'repeat(3, minmax(0, 1fr))' }}
        facts={[
          [
            t.stock,
            <>
              {part.stock}
              {part.isActive && <StockNotice item={part} />}
            </>,
          ],
          [t.price, format.money(part.unitPrice)],
          [t.minStock, String(part.minStockAlert)],
          [t.sku, part.sku],
          [t.category, part.category],
          [t.updatedAt, format.dateTime(part.updatedAt)],
        ]}
      />
      <PartMovements partId={part.id} />
    </Box>
  );
}

function PartSkeleton() {
  return (
    <>
      <Skeleton variant="rectangular" height={48} sx={{ maxWidth: 420, mb: 5 }} />
      <Skeleton variant="rectangular" height={120} sx={{ mb: 5 }} />
      <Skeleton variant="rectangular" height={240} />
    </>
  );
}
