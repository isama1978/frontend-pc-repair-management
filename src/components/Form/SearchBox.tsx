import { IconButton, InputAdornment, TextField } from '@mui/material';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import { useTranslation } from '../../i18n/useTranslation';

interface SearchBoxProps {
  id: string;
  label: string;
  helperText: string;
  value: string;
  onChange: (value: string) => void;
}

/** Texto a buscar, con el botón que envía el formulario que lo contiene. */
export function SearchBox({ onChange, ...props }: SearchBoxProps) {
  const t = useTranslation('common');
  return (
    <TextField
      {...props}
      onChange={(event) => onChange(event.target.value)}
      slotProps={{
        inputLabel: { shrink: true },
        input: {
          endAdornment: (
            <InputAdornment position="end">
              <IconButton type="submit" color="inherit" aria-label={t.search}>
                <SearchOutlined fontSize="small" />
              </IconButton>
            </InputAdornment>
          ),
        },
      }}
    />
  );
}
