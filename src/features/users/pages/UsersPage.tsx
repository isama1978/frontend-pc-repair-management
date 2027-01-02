import { Box, MenuItem, TextField } from '@mui/material';
import { DataState } from '../../../components/Feedback/DataState';
import { EmptyState } from '../../../components/Feedback/EmptyState';
import { FilterCheckbox } from '../../../components/Form/FilterCheckbox';
import { SearchForm } from '../../../components/Form/SearchForm';
import { PageHeader } from '../../../components/Page/PageHeader';
import { Pagination } from '../../../components/Page/Pagination';
import { useTranslation } from '../../../i18n/useTranslation';
import { useUrlParams } from '../../../utils/useUrlParams';
import type { UserRole } from '../../auth/types';
import { useGetUsersQuery } from '../api/usersApi';
import { UserList } from '../components/UserList';

const PAGE_SIZE = 20;
const ROLES: UserRole[] = ['ADMIN', 'TECH'];

export function UsersPage() {
  const t = useTranslation('users');
  const common = useTranslation('common');
  const { params, page, setPage, update } = useUrlParams();
  const search = (params.get('search') ?? '').trim();
  const role = ROLES.find((value) => value === params.get('role'));
  const withInactive = params.has('inactive');
  const users = useGetUsersQuery({
    search,
    role,
    includeInactive: withInactive || undefined,
    page,
    limit: PAGE_SIZE,
  });

  return (
    <>
      <PageHeader title={t.title} />
      <SearchForm
        id="userSearch"
        label={t.search}
        helperText={t.searchHelp}
        search={search}
        onSearch={(value) => update({ search: value })}
      >
        <TextField
          select
          id="role"
          label={t.role}
          value={role ?? ''}
          onChange={(event) => update({ role: event.target.value })}
          slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
          sx={{ width: { xs: '100%', sm: 190 } }}
        >
          <MenuItem value="">{t.allRoles}</MenuItem>
          {ROLES.map((value) => (
            <MenuItem key={value} value={value}>
              {t.roles[value]}
            </MenuItem>
          ))}
        </TextField>
        <FilterCheckbox
          label={t.includeInactive}
          checked={withInactive}
          onChange={(checked) => update({ inactive: checked ? '1' : undefined })}
        />
      </SearchForm>
      <DataState
        query={users}
        isEmpty={({ items }) => items.length === 0}
        empty={
          users.data?.total ? (
            <EmptyState text={common.emptyPage} label={common.firstPage} action={() => setPage(1)} />
          ) : (
            <EmptyState text={t.noMatches} />
          )
        }
      >
        {({ items, limit, total, page: shownPage }) => (
          <Box aria-busy={users.isFetching} sx={{ opacity: users.isFetching ? 0.6 : 1 }}>
            <UserList users={items} />
            <Pagination page={shownPage} limit={limit} total={total} onChange={setPage} />
          </Box>
        )}
      </DataState>
    </>
  );
}
