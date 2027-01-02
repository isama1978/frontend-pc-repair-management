import { useState, type FormEvent, type ReactNode } from 'react';
import { Box, Button } from '@mui/material';
import { useTranslation } from '../../i18n/useTranslation';
import { SearchBox } from './SearchBox';

interface SearchFormProps {
  id: string;
  label: string;
  helperText: string;
  /** Lo buscado. Lo que se está escribiendo queda acá hasta enviarlo. */
  search: string;
  onSearch: (search: string) => void;
  /** Otros filtros, a continuación. */
  children?: ReactNode;
}

/** Búsqueda de un listado por un solo texto. */
export function SearchForm({ search, onSearch, children, ...field }: SearchFormProps) {
  const t = useTranslation('common');
  const [text, setText] = useState(search);
  // La búsqueda también puede cambiar desde afuera: con "atrás" o al quitarla.
  const [last, setLast] = useState(search);
  if (last !== search) {
    setLast(search);
    setText(search);
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSearch(text.trim());
  };

  return (
    <Box
      component="form"
      role="search"
      onSubmit={onSubmit}
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-start',
        columnGap: 3,
        rowGap: 1,
        mb: 4,
      }}
    >
      <Box sx={{ width: { xs: '100%', sm: 380 } }}>
        <SearchBox {...field} value={text} onChange={setText} />
      </Box>
      {search && (
        <Button onClick={() => onSearch('')} sx={{ mt: { sm: 1.5 } }}>
          {t.clearSearch}
        </Button>
      )}
      {children}
    </Box>
  );
}
