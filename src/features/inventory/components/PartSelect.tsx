import { useState } from 'react';
import { Autocomplete, Box, TextField, Typography } from '@mui/material';
import { useErrorMessage } from '../../../config/useErrorMessage';
import { useTranslation } from '../../../i18n/useTranslation';
import { useDebounced } from '../../../utils/useDebounced';
import { useFormat } from '../../../utils/useFormat';
import { useGetInventoryQuery } from '../api/inventoryApi';
import type { InventoryItem } from '../types';

interface PartSelectProps {
  value: InventoryItem | null;
  onChange: (part: InventoryItem | null) => void;
  error?: string;
}

/** Busca en el catálogo por nombre o SKU. Los agotados se ven, pero no se eligen. */
export function PartSelect({ value, onChange, error }: PartSelectProps) {
  const t = useTranslation('inventory');
  const common = useTranslation('common');
  const format = useFormat();
  const errorMessage = useErrorMessage();
  const [text, setText] = useState('');
  const [search, setSearch] = useState('');
  const settledSearch = useDebounced(search.trim());
  const query = useGetInventoryQuery({ search: settledSearch });

  // Mientras llega una búsqueda quedan los resultados anteriores: la lista no parpadea.
  const options = (!query.isError && query.data?.items) || [];
  const isLoading = query.isFetching || settledSearch !== search.trim();
  const hasMore = !value && (query.data?.total ?? 0) > options.length;

  return (
    <Autocomplete
      value={value}
      inputValue={text}
      options={options}
      // Busca la API: acá no se vuelve a filtrar.
      filterOptions={(all) => all}
      getOptionLabel={(part) => part.nameKey}
      getOptionKey={(part) => part.id}
      isOptionEqualToValue={(option, selected) => option.id === selected.id}
      getOptionDisabled={(part) => part.stock === 0}
      loading={isLoading}
      loadingText={common.loading}
      noOptionsText={query.error ? errorMessage(query.error) : t.noMatches}
      clearOnBlur={false}
      clearText={t.clearPart}
      openText={t.openParts}
      closeText={t.closeParts}
      onOpen={() => {
        if (query.isError) void query.refetch();
      }}
      onChange={(_event, part) => onChange(part)}
      onInputChange={(_event, newText, reason) => {
        if (reason === 'input' || reason === 'clear') {
          // Lo escrito ya no es el repuesto elegido: no debe poder confirmarse.
          setText(newText);
          setSearch(newText);
          onChange(null);
        } else if (newText) {
          setText(newText);
        }
      }}
      renderOption={({ key, ...props }, part) => (
        <Box component="li" key={key} {...props}>
          <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
            {part.nameKey}
            <Typography variant="body2" color="textSecondary">
              {part.sku} · {format.money(part.unitPrice)} ·{' '}
              {part.stock === 0 ? t.outOfStock : t.inStock(part.stock)}
            </Typography>
          </Box>
        </Box>
      )}
      renderInput={(params) => (
        <TextField
          {...params}
          label={t.part}
          required
          autoFocus
          error={!!error}
          helperText={error ?? (hasMore ? t.moreMatches : t.searchHelp)}
        />
      )}
    />
  );
}
