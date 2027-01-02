import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, InputAdornment, TextField, Typography } from '@mui/material';
import * as z from 'zod';
import { useAppSelector } from '../../../app/hooks';
import { ConfirmDialog } from '../../../components/Feedback/ConfirmDialog';
import { useNotify } from '../../../components/Feedback/useNotify';
import { DayField } from '../../../components/Form/DayField';
import { optionalDay } from '../../../components/Form/optionalDay';
import { useFieldStatus } from '../../../components/Form/useFieldStatus';
import { useTranslation } from '../../../i18n/useTranslation';
import { applyApiErrors, isApiError } from '../../../services/apiError';
import { parseAmount } from '../../../utils/amount';
import { isOutdatedOrder, useUpdateOrderMutation } from '../api/workOrdersApi';
import { EQUIPMENT_MAX, equipmentShape } from '../domain/equipment';
import { orderChanges, toOrderEdit } from '../domain/orderEdit';
import type { Order } from '../types';

const schema = z.object({
  ...equipmentShape,
  technicalDiagnosis: z.string(),
  laborCost: z.string().refine((text) => parseAmount(text) !== undefined),
  deliveryDate: optionalDay,
  notes: z.string().trim().min(5),
});

type FormValues = z.infer<typeof schema>;
const FIELDS = Object.keys(schema.shape) as (keyof FormValues)[];

const fullRow = { gridColumn: '1 / -1' } as const;

interface EditOrderDialogProps {
  order: Order;
  /** Se abre para corregir la mano de obra: empieza en ese campo. */
  focusLabor?: boolean;
  onClose: () => void;
  /** La orden ya no se puede editar, o cambió de manos. Ya se está recargando. */
  onOutdated: () => void;
}

/** Diagnóstico, mano de obra, entrega prevista y datos del equipo. Se monta al abrirlo. */
export function EditOrderDialog({
  order,
  focusLabor = false,
  onClose,
  onOutdated,
}: EditOrderDialogProps) {
  const t = useTranslation('orders');
  const common = useTranslation('common');
  const notify = useNotify();
  const fieldStatus = useFieldStatus();
  const language = useAppSelector((state) => state.ui.language);
  // Se compara con lo que había al abrir, aunque la orden se recargue por detrás.
  const [opened] = useState(order);
  const [defaultValues] = useState<FormValues>({ ...toOrderEdit(order, language), notes: '' });
  const [updateOrder, { isLoading }] = useUpdateOrderMutation();
  const [generalError, setGeneralError] = useState<unknown>();
  const [confirmingDiscard, setConfirmingDiscard] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues });
  const values: FormValues = { ...defaultValues, ...useWatch({ control }) };

  const hasChanges = Object.keys(orderChanges(opened, values)).length > 0;
  const close = () =>
    hasChanges || values.notes.trim() !== '' ? setConfirmingDiscard(true) : onClose();

  const onSubmit = async ({ notes, ...edit }: FormValues) => {
    setGeneralError(undefined);
    const result = await updateOrder({
      id: opened.id,
      data: { ...orderChanges(opened, edit), notes },
    });
    if (!result.error) {
      notify(t.changesSaved);
      onClose();
    } else if (isOutdatedOrder(result.error)) {
      onOutdated();
    } else if (
      !isApiError(result.error) ||
      !applyApiErrors<FormValues>(result.error, FIELDS, setError, {
        LABOR_COST_CANNOT_BE_NEGATIVE: 'laborCost',
      })
    ) {
      setGeneralError(result.error);
    }
  };

  /** Lo que se repite en cada campo: nombre, error y su explicación. */
  const field = (name: keyof FormValues, invalid?: string, help?: string) => ({
    id: `edit-${name}`,
    ...fieldStatus(errors[name], { invalid, help, max: EQUIPMENT_MAX[name] }),
  });

  return (
    <>
      <ConfirmDialog
        open
        wide
        focusContent
        title={t.editOrder}
        confirmLabel={t.saveChanges}
        confirmDisabled={!hasChanges}
        isLoading={isLoading}
        error={generalError}
        onConfirm={() => void handleSubmit(onSubmit)()}
        onClose={close}
      >
        <Box component="dl" sx={{ m: 0, mb: 3, display: 'grid', gap: 0.5 }}>
          {[
            [t.client, opened.client.fullName],
            [t.technician, opened.technician?.fullName],
            [t.reportedFailure, opened.reportedFailure],
          ].map(([label, value]) => (
            <Box key={label} sx={{ overflowWrap: 'anywhere' }}>
              <Typography component="dt" color="textSecondary" sx={{ display: 'inline' }}>
                {label}:
              </Typography>{' '}
              <Typography component="dd" sx={{ display: 'inline', m: 0 }}>
                {value || common.noData}
              </Typography>
            </Box>
          ))}
        </Box>

        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' },
            alignItems: 'start',
            gap: '20px 24px',
          }}
        >
          <TextField
            {...register('technicalDiagnosis')}
            {...field('technicalDiagnosis')}
            label={t.technicalDiagnosis}
            multiline
            autoFocus={!focusLabor}
            sx={fullRow}
          />
          <TextField
            {...register('laborCost')}
            {...field('laborCost', common.invalidAmount)}
            label={t.laborCost}
            required
            autoFocus={focusLabor}
            slotProps={{
              htmlInput: { inputMode: 'decimal' },
              input: { startAdornment: <InputAdornment position="start">$</InputAdornment> },
            }}
          />
          <DayField
            control={control}
            name="deliveryDate"
            {...field('deliveryDate', t.invalidDate)}
            label={t.deliveryDate}
          />
          <TextField
            {...register('equipmentType')}
            {...field('equipmentType', common.requiredField)}
            label={t.equipmentType}
            required
          />
          <TextField
            {...register('brand')}
            {...field('brand', common.requiredField)}
            label={t.brand}
            required
          />
          <TextField {...register('model')} {...field('model')} label={t.model} />
          <TextField
            {...register('serialNumber')}
            {...field('serialNumber')}
            label={t.serialNumber}
          />
          <TextField
            {...register('aestheticCondition')}
            {...field('aestheticCondition')}
            label={t.aestheticCondition}
            multiline
            sx={fullRow}
          />
          <TextField
            {...register('notes')}
            {...field('notes', t.invalidNotes, t.editNotesHelp)}
            label={t.statusNotes}
            multiline
            required
            sx={fullRow}
          />
        </Box>
      </ConfirmDialog>

      {/* Afuera del otro: si no, al confirmar se enviarían los dos formularios. */}
      {confirmingDiscard && (
        <ConfirmDialog
          open
          destructive
          title={t.discardTitle}
          confirmLabel={t.discardChanges}
          onConfirm={onClose}
          onClose={() => setConfirmingDiscard(false)}
        >
          {t.discardDescription}
        </ConfirmDialog>
      )}
    </>
  );
}
