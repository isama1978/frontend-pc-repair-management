import { Typography } from '@mui/material';
import { ConfirmDialog } from '../../../components/Feedback/ConfirmDialog';
import { useNotify } from '../../../components/Feedback/useNotify';
import { useTranslation } from '../../../i18n/useTranslation';
import { isOutdatedOrder, useRemoveOrderPartMutation } from '../api/workOrdersApi';
import type { OrderPart } from '../types';

interface RemovePartDialogProps {
  orderId: string;
  part: OrderPart;
  onClose: () => void;
  onRemoved: () => void;
  /** Ya no está en la orden, o la orden cambió. Ya se está recargando. */
  onOutdated: () => void;
}

/** Confirma qué vuelve al stock. Se monta al abrirlo. */
export function RemovePartDialog({
  orderId,
  part,
  onClose,
  onRemoved,
  onOutdated,
}: RemovePartDialogProps) {
  const t = useTranslation('orders');
  const common = useTranslation('common');
  const notify = useNotify();
  const [removePart, { isLoading, error }] = useRemoveOrderPartMutation();

  const onConfirm = async () => {
    // El id del renglón, no el del repuesto en el inventario.
    const result = await removePart({ id: orderId, orderPartId: part.id });
    if (!result.error) {
      notify(t.partRemoved);
      onRemoved();
    } else if (isOutdatedOrder(result.error)) {
      onOutdated();
    }
  };

  return (
    <ConfirmDialog
      open
      destructive
      title={t.removePartTitle}
      confirmLabel={t.removePart}
      isLoading={isLoading}
      error={isOutdatedOrder(error) ? undefined : error}
      onConfirm={() => void onConfirm()}
      onClose={onClose}
    >
      <Typography sx={{ mb: 1, fontWeight: 500, overflowWrap: 'anywhere' }}>
        {part.partName ?? common.noData} × {part.quantity}
      </Typography>
      <Typography>{t.backToStock(part.quantity)}</Typography>
    </ConfirmDialog>
  );
}
