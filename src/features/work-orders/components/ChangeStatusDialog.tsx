import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { TextField, Typography } from '@mui/material';
import * as z from 'zod';
import { ConfirmDialog } from '../../../components/Feedback/ConfirmDialog';
import { useNotify } from '../../../components/Feedback/useNotify';
import { useTranslation } from '../../../i18n/useTranslation';
import { applyApiErrors, isApiError } from '../../../services/apiError';
import { useFormat } from '../../../utils/useFormat';
import { isOutdatedOrder, useChangeOrderStatusMutation } from '../api/workOrdersApi';
import type { NextStatus, Order } from '../types';

const schema = z.object({ notes: z.string().trim().min(5) });
type FormValues = z.infer<typeof schema>;

interface ChangeStatusDialogProps {
  order: Order;
  target: NextStatus;
  /** La acción, igual que en el botón que lo abrió. */
  title: string;
  onClose: () => void;
  /** Otra persona cambió la orden mientras tanto. Ya se está recargando. */
  onOutdated: () => void;
}

/** Pide la nota y cambia el estado. Se monta al abrirlo. */
export function ChangeStatusDialog({
  order,
  target,
  title,
  onClose,
  onOutdated,
}: ChangeStatusDialogProps) {
  const t = useTranslation('orders');
  const format = useFormat();
  const notify = useNotify();
  // La orden se actualiza un instante antes de cerrar: se conserva lo que se abrió.
  const [opened] = useState({ status: order.status, title });
  const [changeStatus, { isLoading }] = useChangeOrderStatusMutation();
  const [error, setGeneralError] = useState<unknown>();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: { notes: '' } });

  // La API no tiene un campo para la respuesta: queda en la nota.
  const isClientAnswer = opened.status === 'PRESUPUESTADO';

  const onSubmit = async ({ notes }: FormValues) => {
    setGeneralError(undefined);
    const result = await changeStatus({ id: order.id, data: { status: target, notes } });
    if (!result.error) {
      notify(t.statusSaved);
      onClose();
    } else if (isOutdatedOrder(result.error)) {
      onOutdated();
    } else if (
      !isApiError(result.error) ||
      !applyApiErrors<FormValues>(result.error, ['notes'], setError)
    ) {
      setGeneralError(result.error);
    }
  };

  return (
    <ConfirmDialog
      open
      title={opened.title}
      confirmLabel={opened.title}
      focusContent
      isLoading={isLoading}
      error={error}
      onConfirm={() => void handleSubmit(onSubmit)()}
      onClose={onClose}
    >
      <Typography sx={{ mb: 2 }}>
        {target === 'PRESUPUESTADO'
          ? t.quoteTotal(format.money(order.totalAmount))
          : t.statusChange(t.status[opened.status], t.status[target])}
      </Typography>
      <TextField
        {...register('notes')}
        id="statusNotes"
        label={isClientAnswer ? t.clientAnswer : t.statusNotes}
        multiline
        autoFocus
        required
        error={!!errors.notes}
        helperText={
          errors.notes?.type === 'server'
            ? errors.notes.message
            : errors.notes
              ? t.invalidNotes
              : t.notesHelp
        }
      />
    </ConfirmDialog>
  );
}
