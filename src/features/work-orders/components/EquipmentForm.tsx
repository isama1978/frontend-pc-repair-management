import { useRef, useState } from 'react';
import { Controller, type FieldErrors, type UseFormReturn } from 'react-hook-form';
import { Alert, Autocomplete, Box, Button, TextField } from '@mui/material';
import { DayField } from '../../../components/Form/DayField';
import { useFieldStatus } from '../../../components/Form/useFieldStatus';
import { useErrorMessage } from '../../../config/useErrorMessage';
import { useTranslation } from '../../../i18n/useTranslation';
import { applyApiErrors, isApiError } from '../../../services/apiError';
import { useCreateOrderMutation } from '../api/workOrdersApi';
import { EQUIPMENT_MAX } from '../domain/equipment';
import { NEW_ORDER_FIELDS, toCreateOrder, type NewOrderFields } from '../domain/newOrder';
import type { OrderDetail } from '../types';

const fullRow = { gridColumn: '1 / -1' } as const;

interface EquipmentFormProps {
  clientId: string;
  /** Vive en la pantalla: al volver al paso anterior se conserva lo escrito. */
  form: UseFormReturn<NewOrderFields>;
  onCreated: (order: OrderDetail) => void;
}

/** El equipo que se recibe y su falla. */
export function EquipmentForm({ clientId, form, onCreated }: EquipmentFormProps) {
  const t = useTranslation('orders');
  const common = useTranslation('common');
  const errorMessage = useErrorMessage();
  const fieldStatus = useFieldStatus();
  const [createOrder, { isLoading }] = useCreateOrderMutation();
  const [generalError, setGeneralError] = useState<unknown>();
  const {
    register,
    control,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = form;

  // La validación es asíncrona: un doble clic llega antes de que el botón se deshabilite.
  const isSending = useRef(false);
  const onSubmit = async (fields: NewOrderFields) => {
    if (isSending.current) return;
    isSending.current = true;
    setGeneralError(undefined);
    const { data, error } = await createOrder(toCreateOrder(clientId, fields));
    if (data) {
      onCreated(data);
      return;
    }
    isSending.current = false;
    if (!isApiError(error) || !applyApiErrors(error, NEW_ORDER_FIELDS, setError)) {
      setGeneralError(error);
    }
  };

  // El primero que se ve: sin esto, el foco sigue el orden en que se registraron.
  const onInvalid = (invalid: FieldErrors<NewOrderFields>) => {
    const first = NEW_ORDER_FIELDS.find((name) => invalid[name]);
    if (first) setFocus(first);
  };

  const status = (name: keyof NewOrderFields, invalid?: string, help?: string) => ({
    id: `order-${name}`,
    ...fieldStatus(errors[name], { invalid, help, max: EQUIPMENT_MAX[name] }),
  });

  return (
    <Box
      component="form"
      noValidate
      onSubmit={(event) => void handleSubmit(onSubmit, onInvalid)(event)}
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' },
        alignItems: 'start',
        gap: '20px 24px',
      }}
    >
      <Controller
        control={control}
        name="equipmentType"
        render={({ field }) => (
          <Autocomplete
            freeSolo
            options={t.equipmentTypes}
            inputValue={field.value}
            onInputChange={(_event, text) => field.onChange(text)}
            renderInput={(params) => (
              <TextField
                {...params}
                {...status('equipmentType', common.requiredField, t.equipmentTypeHelp)}
                id={params.id}
                inputRef={field.ref}
                label={t.equipmentType}
                required
              />
            )}
          />
        )}
      />
      <TextField
        {...register('brand')}
        {...status('brand', common.requiredField)}
        label={t.brand}
        required
      />
      <TextField {...register('model')} {...status('model')} label={t.model} />
      <TextField
        {...register('serialNumber')}
        {...status('serialNumber')}
        label={t.serialNumber}
      />
      <TextField
        {...register('reportedFailure')}
        {...status('reportedFailure', common.requiredField)}
        label={t.reportedFailure}
        multiline
        required
        sx={fullRow}
      />
      <TextField
        {...register('aestheticCondition')}
        {...status('aestheticCondition')}
        label={t.aestheticCondition}
        multiline
        sx={fullRow}
      />
      <DayField
        control={control}
        name="deliveryDate"
        {...status('deliveryDate', t.invalidDate)}
        label={t.deliveryDate}
      />
      <TextField
        {...register('notes')}
        {...status('notes', undefined, t.notesHelp)}
        label={t.optionalNote}
        multiline
        sx={fullRow}
      />
      {generalError !== undefined && (
        <Alert severity="error" sx={fullRow}>
          {errorMessage(generalError)}
        </Alert>
      )}
      <Button
        type="submit"
        variant="contained"
        disabled={isLoading}
        sx={{ ...fullRow, justifySelf: 'start', mt: 1.5 }}
      >
        {t.createOrder}
      </Button>
    </Box>
  );
}
