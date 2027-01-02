import { useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, TextField, Typography } from '@mui/material';
import * as z from 'zod';
import { ConfirmDialog } from '../../../components/Feedback/ConfirmDialog';
import { useNotify } from '../../../components/Feedback/useNotify';
import { useFieldStatus } from '../../../components/Form/useFieldStatus';
import { useTranslation } from '../../../i18n/useTranslation';
import { applyApiErrors, isApiError } from '../../../services/apiError';
import { parseCount } from '../../../utils/amount';
import { useAdjustStockMutation } from '../api/inventoryApi';
import type { InventoryItem, StockAdjustment } from '../types';

const REASON_MAX = 500;

interface AdjustStockDialogProps {
  /** El que se ve en la ficha: si falla por el stock, acá llega el dato nuevo. */
  part: InventoryItem;
  kind: StockAdjustment;
  onClose: () => void;
}

/** Ingreso o egreso manual, con su motivo. Se monta al abrirlo. */
export function AdjustStockDialog({ part, kind, onClose }: AdjustStockDialogProps) {
  const t = useTranslation('inventory');
  const notify = useNotify();
  const fieldStatus = useFieldStatus();
  const [adjustStock, { isLoading }] = useAdjustStockMutation();
  const [generalError, setGeneralError] = useState<unknown>();
  // `isLoading` llega después de validar: un doble clic registraría dos movimientos.
  const isSending = useRef(false);

  const isIncrease = kind === 'increase';
  const title = isIncrease ? t.increase : t.decrease;
  const isInRange = (text: string) => {
    const quantity = parseCount(text) ?? 0;
    return quantity >= 1 && (isIncrease || quantity <= part.stock);
  };
  const schema = z.object({
    quantity: z.string().refine(isInRange),
    reason: z.string().trim().min(5).max(REASON_MAX),
  });
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { quantity: '', reason: '' } });
  const quantityText = useWatch({ control, name: 'quantity' });

  const onSubmit = async ({ quantity, reason }: z.infer<typeof schema>) => {
    if (isSending.current) return;
    isSending.current = true;
    setGeneralError(undefined);
    const result = await adjustStock({
      id: part.id,
      kind,
      data: { quantity: parseCount(quantity)!, reason },
    });
    isSending.current = false;
    if (!result.error) {
      notify(t.adjusted(result.data.stock));
      onClose();
    } else if (
      !isApiError(result.error) ||
      !applyApiErrors(result.error, ['quantity', 'reason'], setError, {
        INSUFFICIENT_STOCK: 'quantity',
      })
    ) {
      setGeneralError(result.error);
    }
  };

  const quantityHelp = isIncrease
    ? t.quantityMin
    : part.stock === 0
      ? t.nothingToDecrease
      : t.quantityRange(part.stock);
  const change = (parseCount(quantityText) ?? 0) * (isIncrease ? 1 : -1);

  return (
    <ConfirmDialog
      open
      focusContent
      title={title}
      confirmLabel={title}
      // Lo retiraron mientras tanto: ya no se puede ajustar.
      confirmDisabled={!part.isActive}
      isLoading={isLoading}
      error={generalError}
      onConfirm={() => void handleSubmit(onSubmit)()}
      onClose={onClose}
    >
      <Typography sx={{ mb: 2.5, overflowWrap: 'anywhere' }}>
        {part.nameKey}: {t.inStock(part.stock)}.
      </Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2.5 }}>
        <TextField
          {...register('quantity')}
          {...fieldStatus(errors.quantity, { invalid: quantityHelp })}
          id="adjust-quantity"
          label={t.quantity}
          required
          autoFocus
          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
        />
        <TextField
          {...register('reason')}
          {...fieldStatus(errors.reason, {
            invalid: t.reasonMin,
            help: isIncrease ? t.increaseReasonHelp : t.decreaseReasonHelp,
            max: REASON_MAX,
          })}
          id="adjust-reason"
          label={t.reason}
          required
          multiline
        />
        {isInRange(quantityText) && (
          <Typography variant="lead">{t.stockResult(part.stock + change)}</Typography>
        )}
      </Box>
    </ConfirmDialog>
  );
}
