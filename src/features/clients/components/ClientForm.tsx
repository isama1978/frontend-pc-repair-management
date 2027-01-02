import { useState, type ReactNode } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Box, Button, TextField } from '@mui/material';
import * as z from 'zod';
import { useErrorMessage } from '../../../config/useErrorMessage';
import { useTranslation } from '../../../i18n/useTranslation';
import { applyApiErrors, isApiError } from '../../../services/apiError';

/** Largos máximos de la API. */
const MAX = { fullname: 255, dni: 40, phone: 20, email: 255 } as const;

const schema = z.object({
  fullname: z.string().trim().min(1).max(MAX.fullname),
  dni: z.string().trim().min(1).max(MAX.dni),
  phone: z.string().trim().min(1).max(MAX.phone),
  email: z.union([z.literal(''), z.email().max(MAX.email)]),
  address: z.string().trim(),
  notes: z.string().trim(),
});

/** Como está escrito: los opcionales vacíos son `''`. */
export type ClientFields = z.infer<typeof schema>;
const FIELDS = Object.keys(schema.shape) as (keyof ClientFields)[];

const EMPTY: ClientFields = {
  fullname: '',
  dni: '',
  phone: '',
  email: '',
  address: '',
  notes: '',
};

const fullRow = { gridColumn: '1 / -1' } as const;

interface ClientFormProps {
  initial?: Partial<ClientFields>;
  submitLabel: string;
  /** Devuelve el error, si lo hubo: el formulario lo muestra donde corresponda. */
  onSave: (fields: ClientFields) => Promise<unknown>;
  onCancel: () => void;
  isSaving: boolean;
  /** Qué ofrecer si ese DNI ya es de otro cliente. */
  renderTaken?: (dni: string) => ReactNode;
}

export function ClientForm({
  initial,
  submitLabel,
  onSave,
  onCancel,
  isSaving,
  renderTaken,
}: ClientFormProps) {
  const t = useTranslation('clients');
  const common = useTranslation('common');
  const errorMessage = useErrorMessage();
  const [generalError, setGeneralError] = useState<unknown>();
  const [takenDni, setTakenDni] = useState<string>();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ClientFields>({
    resolver: zodResolver(schema),
    defaultValues: { ...EMPTY, ...initial },
  });
  const dni = useWatch({ control, name: 'dni' }).trim();

  const onSubmit = async (fields: ClientFields) => {
    setGeneralError(undefined);
    setTakenDni(undefined);
    const error = await onSave(fields);
    if (error === undefined) return;
    if (isApiError(error)) {
      if (error.code === 'DNI_ALREADY_EXISTS') setTakenDni(fields.dni);
      if (applyApiErrors(error, FIELDS, setError, { DNI_ALREADY_EXISTS: 'dni' })) return;
    }
    setGeneralError(error);
  };

  const field = (name: keyof ClientFields, invalid?: string) => {
    const error = errors[name];
    const text =
      error?.type === 'server'
        ? error.message
        : error?.type === 'too_big' && name in MAX
          ? common.tooLong(MAX[name as keyof typeof MAX])
          : invalid;
    return { ...register(name), id: `client-${name}`, error: !!error, helperText: error && text };
  };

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
        {...field('fullname', common.requiredField)}
        label={t.fullname}
        required
        autoFocus={!initial?.fullname}
        sx={fullRow}
      />
      <TextField
        {...field('dni', common.requiredField)}
        label={t.dni}
        required
        autoFocus={!!initial?.fullname}
      />
      <TextField
        {...field('phone', common.requiredField)}
        type="tel"
        label={t.phone}
        required
      />
      {takenDni !== undefined && takenDni === dni && renderTaken && (
        <Box sx={fullRow}>{renderTaken(takenDni)}</Box>
      )}
      <TextField
        {...field('email', common.invalidEmail)}
        type="email"
        label={t.email}
        sx={fullRow}
      />
      <TextField {...field('address')} label={t.address} sx={fullRow} />
      <TextField {...field('notes')} label={t.notes} multiline sx={fullRow} />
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
