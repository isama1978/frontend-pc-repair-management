import { useState } from 'react';
import { flushSync } from 'react-dom';
import { Button, Typography } from '@mui/material';
import { ConfirmDialog } from '../../../components/Feedback/ConfirmDialog';
import { useNotify } from '../../../components/Feedback/useNotify';
import { useTranslation } from '../../../i18n/useTranslation';
import { useSetPartActiveMutation } from '../api/inventoryApi';
import type { InventoryItem } from '../types';

interface RetirePartProps {
  part: InventoryItem;
  /** Este botón ya no va a estar: el foco tiene que seguir en otro lado. */
  onRetired: () => void;
}

/** Retira del catálogo, con confirmación. */
export function RetirePart({ part, onRetired }: RetirePartProps) {
  const t = useTranslation('inventory');
  const notify = useNotify();
  const [confirming, setConfirming] = useState(false);
  const [setActive, { isLoading, error, reset }] = useSetPartActiveMutation();

  const onConfirm = async () => {
    const result = await setActive({ id: part.id, isActive: false });
    if (result.error) return;
    notify(t.retiredDone);
    flushSync(() => setConfirming(false));
    onRetired();
  };

  return (
    <>
      <Button
        color="error"
        onClick={() => {
          reset();
          setConfirming(true);
        }}
      >
        {t.retire}
      </Button>
      {confirming && (
        <ConfirmDialog
          open
          destructive
          title={t.retireTitle}
          confirmLabel={t.retire}
          isLoading={isLoading}
          error={error}
          onConfirm={() => void onConfirm()}
          onClose={() => setConfirming(false)}
        >
          <Typography sx={{ mb: 1, fontWeight: 500, overflowWrap: 'anywhere' }}>
            {part.nameKey}
          </Typography>
          {part.stock > 0 && <Typography sx={{ mb: 1 }}>{t.retireStock(part.stock)}</Typography>}
          <Typography>{t.retireDescription}</Typography>
        </ConfirmDialog>
      )}
    </>
  );
}
