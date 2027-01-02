import { useState } from 'react';
import { flushSync } from 'react-dom';
import { useParams } from 'react-router-dom';
import { Box, Button, Skeleton, Typography } from '@mui/material';
import { useAppSelector } from '../../../app/hooks';
import { DataState } from '../../../components/Feedback/DataState';
import { MessagePage } from '../../../components/Feedback/MessagePage';
import { FactList } from '../../../components/Page/FactList';
import { useTranslation } from '../../../i18n/useTranslation';
import { useEditMode } from '../../../utils/useEditMode';
import { useFormat } from '../../../utils/useFormat';
import { isItemMissing, useGetInventoryItemQuery } from '../api/inventoryApi';
import { AdjustStockDialog } from '../components/AdjustStockDialog';
import { EditPartForm } from '../components/EditPartForm';
import { PartMovements } from '../components/PartMovements';
import { RestorePart } from '../components/RestorePart';
import { RetirePart } from '../components/RetirePart';
import { StockNotice } from '../components/StockNotice';
import type { InventoryItem, StockAdjustment } from '../types';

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
      {(data) => <PartDetails key={data.id} part={data} />}
    </DataState>
  );
}

function PartDetails({ part }: { part: InventoryItem }) {
  const t = useTranslation('inventory');
  const format = useFormat();
  const isAdmin = useAppSelector((state) => state.auth.user?.role === 'ADMIN');
  const { isEditing, titleRef, openEdit, closeEdit } = useEditMode(isAdmin);

  const focusTitle = () => titleRef.current?.focus();
  const [adjusting, setAdjusting] = useState<StockAdjustment | null>(null);
  const closeAdjust = () => {
    flushSync(() => setAdjusting(null));
    // Si lo retiraron, el botón que lo abrió ya no está.
    if (!part.isActive) focusTitle();
  };

  if (isEditing) {
    return (
      <Box sx={{ maxWidth: 640 }}>
        <Typography variant="h2" component="h1" sx={{ mb: 4 }}>
          {t.edit}
        </Typography>
        <EditPartForm part={part} onDone={closeEdit} onCancel={closeEdit} />
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 5 }}>
      <div>
        <Typography
          ref={titleRef}
          tabIndex={-1}
          variant="h2"
          component="h1"
          sx={{ overflowWrap: 'anywhere', outline: 'none' }}
        >
          {part.nameKey}
        </Typography>
        {!part.isActive && (
          <Typography variant="lead" color="textSecondary" sx={{ mt: 0.75 }}>
            {t.retiredNotice}
          </Typography>
        )}
        {isAdmin && (
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mt: 3 }}>
            {/* De un retirado no se ajusta el stock: la API lo rechaza. */}
            {part.isActive ? (
              <>
                <Button variant="contained" onClick={() => setAdjusting('increase')}>
                  {t.increase}
                </Button>
                <Button variant="outlined" onClick={() => setAdjusting('decrease')}>
                  {t.decrease}
                </Button>
              </>
            ) : (
              <RestorePart partId={part.id} onRestored={focusTitle} />
            )}
            <Button onClick={openEdit}>{t.edit}</Button>
            {part.isActive && <RetirePart part={part} onRetired={focusTitle} />}
          </Box>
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

      {adjusting && (
        <AdjustStockDialog part={part} kind={adjusting} onClose={closeAdjust} />
      )}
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
