import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Grid, TextField } from '@mui/material';
import * as z from 'zod';
import { useNotify } from '../../../components/Feedback/useNotify';
import { useErrorMessage } from '../../../config/useErrorMessage';
import { useTranslation } from '../../../i18n/useTranslation';
import { useAddOrderPartMutation } from '../api/workOrdersApi';

const partSchema = z.object({
  partId: z.uuid(),
  quantity: z.number().int().min(1),
});

type PartFormValues = z.infer<typeof partSchema>;

/** Provisorio: HU-14 reemplaza el ID por un buscador de repuestos. */
export function AddPartForm({ orderId }: { orderId: string }) {
  const t = useTranslation('orders');
  const errorMessage = useErrorMessage();
  const notify = useNotify();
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
    if (result.error) return;
    reset();
    notify(t.partAdded);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {errorMessage(error)}
        </Alert>
      )}
      <Grid container spacing={2} >
        <Grid size={{ xs: 12, sm: 5 }}>
          <TextField
            {...register('partId')}
            id="partId"
            label={t.partIdLabel}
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
            error={!!errors.quantity}
            helperText={errors.quantity && t.invalidQuantity}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Button
            type="submit"
            variant="outlined"
            fullWidth
            disabled={isLoading}
            sx={{ px: 1 }}
          >
            {t.addPartBtn}
          </Button>
        </Grid>
      </Grid>
    </form>
  );
}
