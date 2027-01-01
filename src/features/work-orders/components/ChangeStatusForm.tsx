import { useState, type FormEvent } from 'react';
import { Alert, Box, Button, MenuItem, TextField, Typography } from '@mui/material';
import { useNotify } from '../../../components/Feedback/useNotify';
import { useErrorMessage } from '../../../config/useErrorMessage';
import { useTranslation } from '../../../i18n/useTranslation';
import { useChangeOrderStatusMutation } from '../api/workOrdersApi';
import { NEXT_STATUSES } from '../domain/orderRules';
import type { NextStatus, Order } from '../types';

const MIN_NOTES = 5;

/** Provisorio: HU-12 lo reemplaza por un botón para cada paso. */
export function ChangeStatusForm({ order }: { order: Order }) {
  const t = useTranslation('orders');
  const errorMessage = useErrorMessage();
  const notify = useNotify();
  const [changeStatus, { isLoading, error }] = useChangeOrderStatusMutation();

  const options = NEXT_STATUSES[order.status];
  const [status, setStatus] = useState<NextStatus>(options[0]);
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const notesInvalid = notes.trim().length < MIN_NOTES;

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (notesInvalid) return;
    const result = await changeStatus({ id: order.id, data: { status, notes: notes.trim() } });
    if (!result.error) notify(t.statusSaved);
  };

  return (
    <Box
      component="form"
      onSubmit={onSubmit}
      noValidate
      sx={{ display: 'grid', gap: 2 }}
    >
      <Typography variant="h3" component="h2">
        {t.changeStatusTitle}
      </Typography>
      {error && <Alert severity="error">{errorMessage(error)}</Alert>}
      <TextField
        select
        id="newStatus"
        label={t.newStatus}
        value={status}
        onChange={(event) => setStatus(event.target.value as NextStatus)}
      >
        {options.map((option) => (
          <MenuItem key={option} value={option}>
            {t.status[option]}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        required
        multiline
        id="statusNotes"
        label={t.statusNotes}
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
        error={submitted && notesInvalid}
        helperText={submitted && notesInvalid ? t.invalidNotes : undefined}
      />
      <Button
        type="submit"
        variant="contained"
        disabled={isLoading}
        sx={{ justifySelf: 'start' }}
      >
        {t.changeStatusBtn}
      </Button>
    </Box>
  );
}
