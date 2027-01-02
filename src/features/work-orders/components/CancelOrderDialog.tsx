import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, TextField, Typography } from '@mui/material';
import * as z from 'zod';
import { ConfirmDialog } from '../../../components/Feedback/ConfirmDialog';
import { useNotify } from '../../../components/Feedback/useNotify';
import { useTranslation } from '../../../i18n/useTranslation';
import { applyApiErrors, isApiError } from '../../../services/apiError';
import { useFormat } from '../../../utils/useFormat';
import { isOutdatedOrder, useCancelOrderMutation, useGetOrderQuery } from '../api/workOrdersApi';
import type { OrderDetail } from '../types';

const schema = z.object({ reason: z.string().trim().min(5).max(500) });
type FormValues = z.infer<typeof schema>;

interface CancelOrderDialogProps {
  order: OrderDetail;
  onClose: () => void;
  onCancelled: () => void;
  /** Una orden cancelada ya no se edita: para no cobrar hay que corregirla antes. */
  onEditLabor: () => void;
  /** Otra persona cambió la orden mientras tanto. Ya se está recargando. */
  onOutdated: () => void;
}

/** Pide el motivo y avisa qué pasa con los repuestos y el cobro. Se monta al abrirlo. */
export function CancelOrderDialog({
  order,
  onClose,
  onCancelled,
  onEditLabor,
  onOutdated,
}: CancelOrderDialogProps) {
  const t = useTranslation('orders');
  const format = useFormat();
  const notify = useNotify();
  const [cancelOrder, { isLoading }] = useCancelOrderMutation();
  const [generalError, setGeneralError] = useState<unknown>();
  // Al abrirse vuelve a pedir la orden: pudieron cambiar los repuestos o la mano de obra.
  const { isFetching } = useGetOrderQuery(order.id);
  const returnsParts = order.parts.length > 0;
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { reason: '' } });

  const onSubmit = async (data: FormValues) => {
    setGeneralError(undefined);
    const result = await cancelOrder({ id: order.id, data });
    if (!result.error) {
      notify(t.cancelled);
      onCancelled();
    } else if (isOutdatedOrder(result.error)) {
      onOutdated();
    } else if (
      !isApiError(result.error) ||
      !applyApiErrors<FormValues>(result.error, ['reason'], setError)
    ) {
      setGeneralError(result.error);
    }
  };

  return (
    <ConfirmDialog
      open
      wide
      destructive
      focusContent
      title={t.cancelTitle}
      confirmLabel={t.cancelOrder}
      confirmDisabled={isFetching}
      isLoading={isLoading}
      error={generalError}
      onConfirm={() => void handleSubmit(onSubmit)()}
      onClose={onClose}
    >
      <Typography sx={{ mb: 2 }}>
        {t.cancelNotice} {returnsParts && t.partsReturn}
      </Typography>
      {order.laborCost > 0 && (
        <Alert severity="info" sx={{ mb: 3 }}>
          <div>{t.laborDue(format.money(order.laborCost))}</div>
          <Button disabled={isLoading} onClick={onEditLabor} sx={{ ml: -1 }}>
            {t.editLabor}
          </Button>
        </Alert>
      )}
      <TextField
        {...register('reason')}
        id="cancelReason"
        label={t.cancellationReason}
        multiline
        autoFocus
        required
        error={!!errors.reason}
        helperText={
          errors.reason?.type === 'server'
            ? errors.reason.message
            : errors.reason
              ? t.invalidReason
              : t.notesHelp
        }
      />
    </ConfirmDialog>
  );
}
