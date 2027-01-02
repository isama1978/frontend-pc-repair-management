import { Link } from 'react-router-dom';
import { Box, Button, Checkbox, FormControlLabel } from '@mui/material';
import { useAppSelector } from '../../../app/hooks';
import { DataState } from '../../../components/Feedback/DataState';
import { EmptyState } from '../../../components/Feedback/EmptyState';
import { SearchForm } from '../../../components/Form/SearchForm';
import { PageHeader } from '../../../components/Page/PageHeader';
import { Pagination } from '../../../components/Page/Pagination';
import { useTranslation } from '../../../i18n/useTranslation';
import { useUrlParams } from '../../../utils/useUrlParams';
import { useGetInventoryQuery } from '../api/inventoryApi';
import { InventoryList } from '../components/InventoryList';

const PAGE_SIZE = 20;

export function InventoryPage() {
  const t = useTranslation('inventory');
  const isAdmin = useAppSelector((state) => state.auth.user?.role === 'ADMIN');
  const { params, page, setPage, update } = useUrlParams();
  const search = (params.get('search') ?? '').trim();
  const lowStock = params.has('lowStock');
  const withRetired = isAdmin && params.has('retired');
  const inventory = useGetInventoryQuery({
    search,
    // Sin el filtro no se envía: `false` también es un valor.
    lowStock: lowStock || undefined,
    includeInactive: withRetired || undefined,
    page,
    limit: PAGE_SIZE,
  });

  const emptyState = () => {
    if (inventory.data?.total) {
      return { text: t.emptyPage, label: t.firstPage, action: () => setPage(1) };
    }
    if (search) return { text: t.noMatches };
    if (lowStock) return { text: t.noLowStock };
    return { text: t.noParts, ...(isAdmin && { label: t.createFirst, to: '/inventory/new' }) };
  };

  const filter = (name: 'lowStock' | 'retired', label: string, checked: boolean) => (
    <FormControlLabel
      label={label}
      control={
        <Checkbox
          checked={checked}
          onChange={(_event, value) => update({ [name]: value ? '1' : undefined })}
        />
      }
      sx={{ minHeight: 44, mr: 0, mt: { sm: 1.5 } }}
    />
  );

  return (
    <>
      <PageHeader
        title={t.title}
        actions={
          isAdmin && (
            <Button component={Link} to="/inventory/new" variant="contained">
              {t.newPart}
            </Button>
          )
        }
      />
      <SearchForm
        id="inventorySearch"
        label={t.search}
        helperText={t.searchPart}
        search={search}
        onSearch={(value) => update({ search: value })}
      >
        {filter('lowStock', t.onlyLowStock, lowStock)}
        {isAdmin && filter('retired', t.includeRetired, withRetired)}
      </SearchForm>
      <DataState
        query={inventory}
        isEmpty={({ items }) => items.length === 0}
        empty={<EmptyState {...emptyState()} />}
      >
        {({ items, limit, total, page: shownPage }) => (
          <Box aria-busy={inventory.isFetching} sx={{ opacity: inventory.isFetching ? 0.6 : 1 }}>
            <InventoryList items={items} />
            <Pagination page={shownPage} limit={limit} total={total} onChange={setPage} />
          </Box>
        )}
      </DataState>
    </>
  );
}
