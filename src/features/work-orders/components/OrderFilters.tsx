import { useId, useState, type FormEvent } from 'react';
import {
  Box,
  Button,
  IconButton,
  InputAdornment,
  MenuItem,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
} from '@mui/material';
import SearchOutlined from '@mui/icons-material/SearchOutlined';
import TuneOutlined from '@mui/icons-material/TuneOutlined';
import { DateField } from '../../../components/Form/DateField';
import { useTranslation } from '../../../i18n/useTranslation';
import { ORDER_STATUSES } from '../domain/orderRules';
import type { OrdersView, SearchField, useOrderFilters } from '../pages/useOrderFilters';
import type { OrderStatus } from '../types';
import { TechnicianSelect } from './TechnicianSelect';

type OrderFiltersProps = Pick<
  ReturnType<typeof useOrderFilters>,
  | 'filters'
  | 'canFilterByTechnician'
  | 'setView'
  | 'setTechnician'
  | 'setFilters'
  | 'setSearch'
  | 'clearFilters'
>;

/** En pantallas angostas, los filtros, salvo la búsqueda, se agrupan en un panel. */
export function OrderFilters({
  filters,
  canFilterByTechnician,
  setView,
  setTechnician,
  setFilters,
  setSearch,
  clearFilters,
}: OrderFiltersProps) {
  const t = useTranslation('orders');
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const inPanel = [
    filters.technicianId,
    filters.status,
    filters.from,
    filters.to,
  ].filter(Boolean).length;
  const invertedDates = !!filters.from && !!filters.to && filters.from > filters.to;

  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'flex-start',
        rowGap: 2,
        columnGap: { xs: 1, md: 3 },
        mb: 4,
      }}
    >
      <ToggleButtonGroup
        exclusive
        aria-label={t.view}
        value={filters.view}
        onChange={(_event, view: OrdersView | null) => {
          if (view) setView(view);
        }}
        sx={{ mt: { md: 2 } }}
      >
        <ToggleButton value="all">{t.viewAllBtn}</ToggleButton>
        <ToggleButton value="mine">{t.viewMineBtn}</ToggleButton>
      </ToggleButtonGroup>

      <Button
        startIcon={<TuneOutlined fontSize="small" />}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        sx={{ display: { md: 'none' }, ml: 'auto' }}
      >
        {t.filters(inPanel)}
      </Button>

      <Box
        id={panelId}
        sx={{
          display: { xs: open ? 'grid' : 'none', md: 'grid' },
          gridTemplateColumns: {
            xs: '1fr 1fr',
            sm: canFilterByTechnician ? '1fr 1fr' : 'repeat(3, 1fr)',
            md: canFilterByTechnician ? '220px 190px 150px 150px' : '190px 150px 150px',
          },
          gap: { xs: 2, md: 3 },
          width: { xs: '100%', md: 'auto' },
        }}
      >
        {canFilterByTechnician && (
          <TechnicianSelect
            value={filters.technicianId}
            onChange={setTechnician}
            sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}
          />
        )}
        <TextField
          select
          id="status"
          label={t.thStatus}
          value={filters.status}
          onChange={(event) => setFilters({ status: event.target.value as OrderStatus | '' })}
          slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
          sx={{ gridColumn: { xs: '1 / -1', sm: 'auto' } }}
        >
          <MenuItem value="">{t.statusAll}</MenuItem>
          {ORDER_STATUSES.map((value) => (
            <MenuItem key={value} value={value}>
              {t.status[value]}
            </MenuItem>
          ))}
        </TextField>
        <DateField
          id="from"
          label={t.fromLabel}
          value={filters.from}
          onChange={(from) => setFilters({ from })}
        />
        <DateField
          id="to"
          label={t.toLabel}
          value={filters.to}
          onChange={(to) => setFilters({ to })}
          error={invertedDates ? t.invertedDates : undefined}
        />
      </Box>

      <SearchForm
        field={filters.searchField}
        value={filters.search}
        onSearch={setSearch}
        // Con el filtro por técnico no entra en la misma línea: empieza la siguiente.
        alignEnd={!canFilterByTechnician}
      />

      {(inPanel > 0 || filters.search) && (
        <Button onClick={clearFilters} sx={{ mt: { md: 1.5 } }}>
          {t.clearFilters}
        </Button>
      )}
    </Box>
  );
}

interface SearchFormProps {
  field: SearchField;
  value: string;
  onSearch: (field: SearchField, value: string) => void;
  alignEnd: boolean;
}

/** La API busca el valor exacto: se consulta al enviar, no con cada tecla. */
function SearchForm({ field: searchedField, value, onSearch, alignEnd }: SearchFormProps) {
  const t = useTranslation('orders');
  const [field, setField] = useState(searchedField);
  const [text, setText] = useState(value);
  // La búsqueda también puede cambiar desde afuera: con "atrás" o al quitar los filtros.
  const [last, setLast] = useState({ searchedField, value });
  if (last.searchedField !== searchedField || last.value !== value) {
    setLast({ searchedField, value });
    setField(searchedField);
    setText(value);
  }

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSearch(field, text);
  };

  return (
    <Box
      component="form"
      role="search"
      onSubmit={onSubmit}
      sx={{ display: 'flex', gap: 2, width: { xs: '100%', md: 380 }, ml: { md: alignEnd ? 'auto' : 0 } }}
    >
      <TextField
        select
        id="searchField"
        label={t.searchBy}
        value={field}
        onChange={(event) => setField(event.target.value as SearchField)}
        sx={{ flex: '0 0 130px' }}
      >
        <MenuItem value="dni">{t.searchFields.dni}</MenuItem>
        <MenuItem value="serialNumber">{t.searchFields.serialNumber}</MenuItem>
      </TextField>
      <TextField
        id="search"
        label={t.searchText[field]}
        helperText={t.exactValue}
        value={text}
        onChange={(event) => setText(event.target.value)}
        slotProps={{
          inputLabel: { shrink: true },
          input: {
            endAdornment: (
              <InputAdornment position="end">
                <IconButton type="submit" color="inherit" aria-label={t.searchBtn}>
                  <SearchOutlined fontSize="small" />
                </IconButton>
              </InputAdornment>
            ),
          },
        }}
      />
    </Box>
  );
}
