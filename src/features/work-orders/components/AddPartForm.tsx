import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Grid, TextField } from '@mui/material';
import * as z from 'zod';
import { useAppSelector } from '../../../app/hooks';
import { uiDictionaries } from '../../../config/i18nDictionaries';
import { useErrorMessage } from '../../../config/useErrorMessage';
import { useAddOrderPartMutation } from '../api/workOrdersApi';

const partSchema = z.object({
  partId: z.uuid(),
  quantity: z.number().int().min(1),
});

type PartFormValues = z.infer<typeof partSchema>;

/** Provisorio: HU-14 reemplaza el ID por un buscador de repuestos. */
export function AddPartForm({ orderId }: { orderId: string }) {
  const language = useAppSelector((state) => state.ui.language);
  const t = uiDictionaries[language].orders;
  const errorMessage = useErrorMessage();
  const [addPart, { isLoading, error }] = useAddOrderPartMutation();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PartFormValues>({
    resolver: zodResolver(partSchema),
    defaultValues: { partId: '', quantity: 1 },
  });

  const onSubmit = async (data: PartFormValues) => {
    const result = await addPart({ id: orderId, data });
    // Si falla, se conserva lo escrito.
    if (!result.error) reset();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {errorMessage(error)}
        </Alert>
      )}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 6 }}>
          <TextField
            {...register('partId')}
            id="partId"
            label={t.partIdLabel}
            fullWidth
            size="small"
            error={!!errors.partId}
            helperText={errors.partId && t.invalidPartId}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 3 }}>
          <TextField
            {...register('quantity', { valueAsNumber: true })}
            id="quantity"
            type="number"
            label={t.quantity}
            fullWidth
            size="small"
            error={!!errors.quantity}
            helperText={errors.quantity && t.invalidQuantity}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 3 }}>
          <Button type="submit" variant="contained" fullWidth disabled={isLoading}>
            {t.addPartBtn}
          </Button>
        </Grid>
      </Grid>
    </form>
  );
}
