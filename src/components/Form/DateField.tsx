import { useState } from 'react';
import { TextField } from '@mui/material';
import { isDay } from '../../utils/dayRange';

interface DateFieldProps {
  id: string;
  label: string;
  /** `2027-01-15`, o vacío. */
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

/** Campo de fecha del navegador. Avisa solo cuando la fecha está completa. */
export function DateField({ id, label, value, onChange, error }: DateFieldProps) {
  const [draft, setDraft] = useState(value);
  // El valor también puede cambiar desde afuera: con "atrás" o al quitar los filtros.
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    setDraft(value);
  }

  return (
    <TextField
      id={id}
      type="date"
      label={label}
      value={draft}
      error={!!error}
      helperText={error}
      slotProps={{ inputLabel: { shrink: true } }}
      onChange={({ target }) => {
        setDraft(target.value);
        const isIncomplete = (target as HTMLInputElement).validity.badInput;
        // Al escribir el año se pasa por 0002, 0020 y 0202, que son fechas válidas.
        const isDone = target.value === '' ? !isIncomplete : isDay(target.value);
        if (isDone && target.value !== value) onChange(target.value);
      }}
    />
  );
}
