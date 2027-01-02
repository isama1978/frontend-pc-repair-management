import { Link } from 'react-router-dom';
import { Box, Button } from '@mui/material';
import { DataState } from '../../../components/Feedback/DataState';
import { EmptyState } from '../../../components/Feedback/EmptyState';
import { SearchForm } from '../../../components/Form/SearchForm';
import { PageHeader } from '../../../components/Page/PageHeader';
import { Pagination } from '../../../components/Page/Pagination';
import { useTranslation } from '../../../i18n/useTranslation';
import { useUrlParams } from '../../../utils/useUrlParams';
import { useSearchClientsQuery } from '../api/clientsApi';
import { ClientList } from '../components/ClientList';

const PAGE_SIZE = 20;

export function ClientsPage() {
  const t = useTranslation('clients');
  const { params, page, setPage, update } = useUrlParams();
  const search = (params.get('search') ?? '').trim();
  const clients = useSearchClientsQuery({ search, page, limit: PAGE_SIZE });
  // Si no está, se lo registra con lo ya escrito.
  const create = { to: '/clients/new', state: { searched: search } };

  const emptyState = () => {
    if (clients.data?.total) {
      return { text: t.emptyPage, label: t.firstPage, action: () => setPage(1) };
    }
    if (search) return { text: t.noMatches, detail: t.checkAccents, label: t.create, ...create };
    return { text: t.noClients, label: t.createFirst, ...create };
  };

  return (
    <>
      <PageHeader
        title={t.title}
        actions={
          <Button component={Link} {...create} variant="contained">
            {t.newClient}
          </Button>
        }
      />
      <SearchForm
        id="clientSearch"
        label={t.search}
        helperText={t.searchHelp}
        search={search}
        onSearch={(value) => update({ search: value })}
      />
      <DataState
        query={clients}
        isEmpty={({ items }) => items.length === 0}
        empty={<EmptyState {...emptyState()} />}
      >
        {({ items, limit, total, page: shownPage }) => (
          <Box aria-busy={clients.isFetching} sx={{ opacity: clients.isFetching ? 0.6 : 1 }}>
            <ClientList clients={items} />
            <Pagination page={shownPage} limit={limit} total={total} onChange={setPage} />
          </Box>
        )}
      </DataState>
    </>
  );
}
