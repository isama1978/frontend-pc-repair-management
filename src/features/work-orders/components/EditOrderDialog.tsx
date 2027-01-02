import { useState, type FocusEvent, type ChangeEvent } from 'react';
import { useController, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Box, InputAdornment, TextField, Typography } from '@mui/material';
import * as z from 'zod';
import { useAppSelector } from '../../../app/hooks';
import { ConfirmDialog } from '../../../components/Feedback/ConfirmDialog';
import { useNotify } from '../../../components/Feedback/useNotify';
import { useTranslation } from '../../../i18n/useTranslation';
import { applyApiErrors, isApiError } from '../../../services/apiError';
import { parseAmount } from '../../../utils/amount';
import { isDay } from '../../../utils/dayRange';
import { isOutdatedOrder, useUpdateOrderMutation } from '../api/workOrdersApi';
import { orderChanges, toOrderEdit } from '../domain/orderEdit';
import type { Order } from '../types';

/** Largos máximos de la API. */
const MAX = { equipmentType: 50, brand: 50, model: 50, serialNumber: 100 } as const;

const schema = z.object({
  equipmentType: z.string().trim().min(1).max(MAX.equipmentType),
  brand: z.string().trim().min(1).max(MAX.brand),
  model: z.string().trim().max(MAX.model),
  serialNumber: z.string().trim().max(MAX.serialNumber),
  aestheticCondition: z.string(),
  technicalDiagnosis: z.string(),
  laborCost: z.string().refine((text) => parseAmount(text) !== undefined),
  deliveryDate: z.string().refine((day) => day === '' || isDay(day)),
  notes: z.string().trim().min(5),
});

type FormValues = z.infer<typeof schema>;
const FIELDS = Object.keys(schema.shape) as (keyof FormValues)[];

/** Una fecha a medio escribir: el navegador la informa vacía, como si se la hubiera borrado. */
const INCOMPLETE = 'incompleta';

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
  const { field: day } = useController({ control, name: 'deliveryDate' });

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
  const field = (name: keyof FormValues, invalid?: string, help?: string) => {
    const error = errors[name];
    const text =
      error?.type === 'server'
        ? error.message
        : error?.type === 'too_big' && name in MAX
          ? common.tooLong(MAX[name as keyof typeof MAX])
          : invalid;
    return { id: `edit-${name}`, error: !!error, helperText: error ? text : help };
  };

  const onDayChange = ({
    target,
  }: ChangeEvent<HTMLInputElement | HTMLTextAreaElement> | FocusEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    day.onChange(target.validity.badInput ? INCOMPLETE : target.value);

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
            {...field('laborCost', t.invalidAmount)}
            label={t.laborCost}
            required
            autoFocus={focusLabor}
            slotProps={{
              htmlInput: { inputMode: 'decimal' },
              input: { startAdornment: <InputAdornment position="start">$</InputAdornment> },
            }}
          />
          <TextField
            {...field('deliveryDate', t.invalidDate)}
            type="date"
            label={t.deliveryDate}
            name={day.name}
            inputRef={day.ref}
            defaultValue={defaultValues.deliveryDate}
            onChange={onDayChange}
            // Al empezar a escribir una fecha no hay evento de cambio: se revisa al salir.
            onBlur={onDayChange}
            slotProps={{ inputLabel: { shrink: true } }}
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
