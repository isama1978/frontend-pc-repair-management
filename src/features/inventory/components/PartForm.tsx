import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Box, Button, InputAdornment, TextField, Typography } from '@mui/material';
import { useFieldStatus } from '../../../components/Form/useFieldStatus';
import { useErrorMessage } from '../../../config/useErrorMessage';
import { useTranslation } from '../../../i18n/useTranslation';
import { applyApiErrors, isApiError } from '../../../services/apiError';
import { PART_FIELDS, PART_MAX, partSchema, type PartFields } from '../domain/partFields';

const fullRow = { gridColumn: '1 / -1' } as const;
const MAX: Partial<Record<keyof PartFields, number>> = PART_MAX;

interface PartFormProps {
  initial: PartFields;
  /** En un repuesto que ya existe, el stock se ve pero no se edita. */
  isNew?: boolean;
  submitLabel: string;
  /** Devuelve el error, si lo hubo: el formulario lo muestra donde corresponda. */
  onSave: (fields: PartFields) => Promise<unknown>;
  onCancel: () => void;
  isSaving: boolean;
}

export function PartForm({
  initial,
  isNew = false,
  submitLabel,
  onSave,
  onCancel,
  isSaving,
}: PartFormProps) {
  const t = useTranslation('inventory');
  const common = useTranslation('common');
  const errorMessage = useErrorMessage();
  const fieldStatus = useFieldStatus();
  const [generalError, setGeneralError] = useState<unknown>();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<PartFields>({ resolver: zodResolver(partSchema), defaultValues: initial });

  const onSubmit = async (fields: PartFields) => {
    setGeneralError(undefined);
    const error = await onSave(fields);
    if (error === undefined) return;
    if (isApiError(error)) {
      if (error.code === 'SKU_ALREADY_EXISTS') {
        // El listado no muestra los retirados: sin esto, parecería un error.
        setError(
          'sku',
          { type: 'server', message: `${error.message} ${t.maybeRetired}` },
          { shouldFocus: true },
        );
        return;
      }
      if (applyApiErrors(error, PART_FIELDS, setError)) return;
    }
    setGeneralError(error);
  };

  const field = (name: keyof PartFields, invalid: string, help?: string) => ({
    ...register(name),
    id: `part-${name}`,
    required: true,
    ...fieldStatus(errors[name], { invalid, help, max: MAX[name] }),
  });
  const numeric = { htmlInput: { inputMode: 'numeric' } } as const;

  return (
    <Box
      component="form"
      noValidate
      onSubmit={(event) => void handleSubmit(onSubmit)(event)}
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' },
        alignItems: 'start',
        gap: '20px 24px',
      }}
    >
      {generalError !== undefined && (
        <Alert severity="error" sx={fullRow}>
          {errorMessage(generalError)}
        </Alert>
      )}
      <TextField
        {...field('nameKey', common.requiredField)}
        label={t.name}
        autoFocus
        sx={fullRow}
      />
      <TextField {...field('sku', common.requiredField)} label={t.sku} />
      <TextField {...field('category', common.requiredField)} label={t.category} />
      <TextField
        {...field('unitPrice', common.invalidAmount, isNew ? undefined : t.priceHelp)}
        label={t.price}
        slotProps={{
          htmlInput: { inputMode: 'decimal' },
          input: { startAdornment: <InputAdornment position="start">$</InputAdornment> },
        }}
      />
      {isNew && (
        <TextField
          {...field('stock', t.invalidCount)}
          label={t.initialStock}
          slotProps={numeric}
        />
      )}
      <TextField
        {...field('minStockAlert', t.invalidCount, t.minStockHelp)}
        label={t.minStock}
        slotProps={numeric}
      />
      {!isNew && (
        <Typography color="textSecondary" sx={fullRow}>
          {t.stockElsewhere(initial.stock)}
        </Typography>
      )}
      <Box sx={{ ...fullRow, display: 'flex', flexWrap: 'wrap', gap: 2, mt: 1.5 }}>
        <Button type="submit" variant="contained" disabled={isSaving}>
          {submitLabel}
        </Button>
        <Button disabled={isSaving} onClick={onCancel}>
          {common.goBack}
        </Button>
      </Box>
    </Box>
  );
}
