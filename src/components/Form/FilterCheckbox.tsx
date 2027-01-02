import { Checkbox, FormControlLabel } from '@mui/material';

interface FilterCheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

/** Filtro de sí o no, junto a la búsqueda de un listado. */
export function FilterCheckbox({ label, checked, onChange }: FilterCheckboxProps) {
  return (
    <FormControlLabel
      label={label}
      control={<Checkbox checked={checked} onChange={(_event, value) => onChange(value)} />}
      sx={{ minHeight: 44, mr: 0, mt: { sm: 1.5 } }}
    />
  );
}
