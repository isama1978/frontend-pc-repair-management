import { useState, type FormEvent } from 'react';
import { Alert, Button, MenuItem, Paper, TextField, Typography } from '@mui/material';
import { useAppSelector } from '../../../app/hooks';
import { uiDictionaries } from '../../../config/i18nDictionaries';
import { useErrorMessage } from '../../../config/useErrorMessage';
import { useChangeOrderStatusMutation } from '../api/workOrdersApi';
import { NEXT_STATUSES } from '../domain/orderRules';
import type { NextStatus, Order } from '../types';

const MIN_NOTES = 5;

/** Provisorio: HU-12 lo reemplaza por un botón para cada paso. */
export function ChangeStatusForm({ order }: { order: Order }) {
  const language = useAppSelector((state) => state.ui.language);
  const t = uiDictionaries[language].orders;
  const errorMessage = useErrorMessage();
  const [changeStatus, { isLoading, error }] = useChangeOrderStatusMutation();

  const options = NEXT_STATUSES[order.status];
  const [status, setStatus] = useState<NextStatus>(options[0]);
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const notesInvalid = notes.trim().length < MIN_NOTES;

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    if (!notesInvalid) {
      void changeStatus({ id: order.id, data: { status, notes: notes.trim() } });
    }
  };

  return (
    <Paper
      component="form"
      onSubmit={onSubmit}
      noValidate
      elevation={2}
      sx={{ p: 3, mb: 3, display: 'grid', gap: 2 }}
    >
      <Typography variant="h6" component="h2">
        {t.changeStatusTitle}
      </Typography>
      {error && <Alert severity="error">{errorMessage(error)}</Alert>}
      <TextField
        select
        id="newStatus"
        size="small"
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
        size="small"
        label={t.statusNotes}
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
        error={submitted && notesInvalid}
        helperText={submitted && notesInvalid ? t.invalidNotes : undefined}
      />
      <Button type="submit" variant="contained" disabled={isLoading}>
        {t.changeStatusBtn}
      </Button>
    </Paper>
  );
}
