import { useState } from 'react';
import { Box, TextField, Typography } from '@mui/material';
import { ConfirmDialog } from '../../../components/Feedback/ConfirmDialog';
import { useNotify } from '../../../components/Feedback/useNotify';
import { useTranslation } from '../../../i18n/useTranslation';
import { useFormat } from '../../../utils/useFormat';
import {
  isOutdatedOrder,
  useDeliverOrderMutation,
  useGetOrderQuery,
} from '../api/workOrdersApi';
import type { Order } from '../types';

interface DeliverOrderDialogProps {
  order: Order;
  onClose: () => void;
  onDelivered: () => void;
  /** Otra persona cambió la orden mientras tanto. Ya se está recargando. */
  onOutdated: () => void;
}

/** Muestra cuánto cobrar y cierra la orden. Se monta al abrirlo. */
export function DeliverOrderDialog({
  order,
  onClose,
  onDelivered,
  onOutdated,
}: DeliverOrderDialogProps) {
  const t = useTranslation('orders');
  const format = useFormat();
  const notify = useNotify();
  const [notes, setNotes] = useState('');
  const [deliverOrder, { isLoading, error }] = useDeliverOrderMutation();
  // Al abrirse vuelve a pedir la orden: con ella se cobra, y pudo cambiar el total.
  const { isFetching } = useGetOrderQuery(order.id);

  const onConfirm = async () => {
    const note = notes.trim();
    const result = await deliverOrder({ id: order.id, data: note ? { notes: note } : {} });
    if (!result.error) {
      notify(t.delivered);
      onDelivered();
    } else if (isOutdatedOrder(result.error)) {
      onOutdated();
    }
  };

  return (
    <ConfirmDialog
      open
      title={t.deliverTitle}
      confirmLabel={t.deliver}
      confirmDisabled={isFetching}
      isLoading={isLoading}
      error={isOutdatedOrder(error) ? undefined : error}
      onConfirm={() => void onConfirm()}
      onClose={onClose}
    >
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          gap: 1,
          mb: 2,
        }}
      >
        <span>{t.amountDue}</span>
        <Typography variant="amount">{format.money(order.totalAmount)}</Typography>
      </Box>
      <Typography sx={{ mb: 2 }}>{t.deliverNotice}</Typography>
      <TextField
        id="deliverNotes"
        label={t.optionalNote}
        multiline
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
        helperText={t.notesHelp}
      />
    </ConfirmDialog>
  );
}
