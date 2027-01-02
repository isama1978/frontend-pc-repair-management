import type { ChangeEvent, FocusEvent } from 'react';
import { useController, type Control, type FieldPath, type FieldValues } from 'react-hook-form';
import { TextField } from '@mui/material';
import { INCOMPLETE_DAY } from './optionalDay';

type FieldElement = HTMLInputElement | HTMLTextAreaElement;

interface DayFieldProps<T extends FieldValues> {
  control: Control<T>;
  name: FieldPath<T>;
  id: string;
  label: string;
  error?: boolean;
  helperText?: string;
}

/** Fecha optativa de un formulario. Se valida con `optionalDay`. */
export function DayField<T extends FieldValues>({
  control,
  name,
  ...props
}: DayFieldProps<T>) {
  const { field } = useController({ control, name });
  const onChange = ({ target }: ChangeEvent<FieldElement> | FocusEvent<FieldElement>) =>
    field.onChange(target.validity.badInput ? INCOMPLETE_DAY : target.value);

  return (
    <TextField
      {...props}
      type="date"
      name={field.name}
      inputRef={field.ref}
      defaultValue={field.value === INCOMPLETE_DAY ? '' : field.value}
      onChange={onChange}
      // Al empezar a escribir una fecha no hay evento de cambio: se revisa al salir.
      onBlur={onChange}
      slotProps={{ inputLabel: { shrink: true } }}
    />
  );
}
