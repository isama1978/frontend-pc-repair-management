import { useState } from 'react';
import { Alert, Box, TextField, Typography } from '@mui/material';
import { ConfirmDialog } from '../../../components/Feedback/ConfirmDialog';
import { useNotify } from '../../../components/Feedback/useNotify';
import { useTranslation } from '../../../i18n/useTranslation';
import { isApiError } from '../../../services/apiError';
import { useFormat } from '../../../utils/useFormat';
import { useGetInventoryItemQuery } from '../../inventory/api/inventoryApi';
import { PartSelect } from '../../inventory/components/PartSelect';
import type { InventoryItem } from '../../inventory/types';
import { isOutdatedOrder, useAddOrderPartMutation } from '../api/workOrdersApi';
import type { OrderDetail } from '../types';

/** El repuesto elegido ya no se puede usar: hay que elegir otro. */
const UNAVAILABLE_CODES = ['ITEM_INACTIVE', 'ITEM_NOT_FOUND'];

interface AddPartDialogProps {
  order: OrderDetail;
  onClose: () => void;
  /** La orden ya no admite repuestos, o cambió de manos. Ya se está recargando. */
  onOutdated: () => void;
}

/** Elige un repuesto del catálogo y lo descuenta del stock. Se monta al abrirlo. */
export function AddPartDialog({ order, onClose, onOutdated }: AddPartDialogProps) {
  const t = useTranslation('orders');
  const format = useFormat();
  const notify = useNotify();
  const [addPart, { isLoading }] = useAddOrderPartMutation();

  const [selected, setSelected] = useState<InventoryItem | null>(null);
  const [quantityText, setQuantityText] = useState('1');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<unknown>();
  /** Al descartar un repuesto retirado, el buscador empieza de nuevo. */
  const [attempt, setAttempt] = useState(0);

  // Tras un error de stock se vuelve a pedir solo, y acá se ve el dato nuevo.
  const fresh = useGetInventoryItemQuery(selected?.id ?? '', { skip: !selected });
  const part = selected && (fresh.currentData ?? selected);

  const quantity = /^\d+$/.test(quantityText.trim()) ? Number(quantityText) : 0;
  const isValid = part !== null && quantity >= 1 && quantity <= part.stock;
  const code = isApiError(error) ? error.code : undefined;
  const message = isApiError(error) ? error.message : undefined;

  const quantityError = () => {
    if (code === 'INSUFFICIENT_STOCK') return message;
    if (!submitted || !part || isValid) return undefined;
    return part.stock === 0 ? t.partSoldOut : t.quantityRange(part.stock);
  };
  const partError = () => {
    if (code && UNAVAILABLE_CODES.includes(code)) return message;
    return submitted && !part ? t.choosePart : undefined;
  };
  const isFieldError = code === 'INSUFFICIENT_STOCK' || UNAVAILABLE_CODES.includes(code ?? '');

  const onConfirm = async () => {
    setSubmitted(true);
    setError(undefined);
    if (!part || !isValid) return;
    const result = await addPart({ id: order.id, data: { partId: part.id, quantity } });
    if (!result.error) {
      notify(t.partAdded);
      onClose();
    } else if (isOutdatedOrder(result.error)) {
      onOutdated();
    } else {
      setError(result.error);
      if (isApiError(result.error) && UNAVAILABLE_CODES.includes(result.error.code)) {
        setSelected(null);
        setAttempt(attempt + 1);
      }
    }
  };

  return (
    <ConfirmDialog
      open
      wide
      focusContent
      title={t.addPartBtn}
      confirmLabel={t.addPartBtn}
      isLoading={isLoading}
      error={isFieldError ? undefined : error}
      onConfirm={() => void onConfirm()}
      onClose={onClose}
    >
      <Typography sx={{ mb: 2.5 }}>{t.stockNotice}</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 2.5 }}>
        <PartSelect
          key={attempt}
          value={part}
          onChange={(next) => {
            setSelected(next);
            setError(undefined);
          }}
          error={partError()}
        />
        {part && order.parts.some(({ partId }) => partId === part.id) && (
          <Alert severity="info">{t.partRepeated}</Alert>
        )}
        <TextField
          id="quantity"
          label={t.quantity}
          required
          value={quantityText}
          onChange={(event) => {
            setQuantityText(event.target.value);
            setError(undefined);
          }}
          error={!!quantityError()}
          helperText={quantityError() ?? (part && t.available(part.stock))}
          slotProps={{ htmlInput: { inputMode: 'numeric' } }}
          sx={{ maxWidth: { sm: 240 } }}
        />
        {part && isValid && (
          <Typography variant="lead">
            {t.subtotal}: {format.money(part.unitPrice * quantity)}
          </Typography>
        )}
      </Box>
    </ConfirmDialog>
  );
}
