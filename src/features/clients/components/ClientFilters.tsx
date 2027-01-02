import { useState, type FormEvent } from 'react';
import { Box, Button } from '@mui/material';
import { SearchBox } from '../../../components/Form/SearchBox';
import { useTranslation } from '../../../i18n/useTranslation';

interface ClientFiltersProps {
  search: string;
  onSearch: (search: string) => void;
}

export function ClientFilters({ search, onSearch }: ClientFiltersProps) {
  const t = useTranslation('clients');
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
      sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: 2, mb: 4 }}
    >
      <Box sx={{ width: { xs: '100%', sm: 380 } }}>
        <SearchBox
          id="clientSearch"
          label={t.search}
          helperText={t.searchHelp}
          value={text}
          onChange={setText}
        />
      </Box>
      {search && (
        <Button onClick={() => onSearch('')} sx={{ mt: { sm: 1.5 } }}>
          {t.clearSearch}
        </Button>
      )}
    </Box>
  );
}
