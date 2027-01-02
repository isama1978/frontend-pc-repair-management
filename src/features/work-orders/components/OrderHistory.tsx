import { useId, useState } from 'react';
import { Box, Button, Skeleton, Typography } from '@mui/material';
import { useAppSelector } from '../../../app/hooks';
import { DataState, type QueryState } from '../../../components/Feedback/DataState';
import { useTranslation } from '../../../i18n/useTranslation';
import { useFormat } from '../../../utils/useFormat';
import { useGetUserQuery } from '../../users/api/usersApi';
import type { OrderHistoryEntry, Person } from '../types';

/** Entran en dos filas de dos columnas. */
const LATEST = 4;

interface OrderHistoryProps {
  query: QueryState<OrderHistoryEntry[]>;
  technician: Person | null;
}

/** La API lo envía de lo más reciente a lo más antiguo. Si falla, el resto del detalle se sigue viendo. */
export function OrderHistory({ query, technician }: OrderHistoryProps) {
  const t = useTranslation('orders');
  const [showAll, setShowAll] = useState(false);
  const listId = useId();

  return (
    <section>
      <Typography variant="h3" component="h2" sx={{ mb: 1.5 }}>
        {t.historyTitle}
      </Typography>
      <DataState
        query={query}
        skeleton={<Skeleton variant="rectangular" height={160} />}
        isEmpty={(entries) => entries.length === 0}
        empty={t.noHistory}
      >
        {(entries) => (
          <>
            <Box
              component="ol"
              id={listId}
              sx={{
                listStyle: 'none',
                m: 0,
                p: 0,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 420px), 1fr))',
                columnGap: { xs: 5, lg: 9 },
              }}
            >
              {(showAll ? entries : entries.slice(0, LATEST)).map((entry) => (
                <HistoryEntry key={entry.id} entry={entry} technician={technician} />
              ))}
            </Box>
            {entries.length > LATEST && (
              <Button
                aria-expanded={showAll}
                aria-controls={listId}
                onClick={() => setShowAll(!showAll)}
                sx={{ mt: 1.5 }}
              >
                {showAll ? t.showLatest : t.showAll(entries.length)}
              </Button>
            )}
          </>
        )}
      </DataState>
    </section>
  );
}

interface HistoryEntryProps {
  entry: OrderHistoryEntry;
  technician: Person | null;
}

function HistoryEntry({ entry, technician }: HistoryEntryProps) {
  const t = useTranslation('orders');
  const common = useTranslation('common');
  const format = useFormat();
  const author = useAuthor(entry.userId, technician);

  return (
    <Box
      component="li"
      sx={{
        display: 'grid',
        gridTemplateColumns: '116px minmax(0, 1fr)',
        gap: 2,
        py: 1.5,
        borderTop: 1,
        borderColor: 'divider',
      }}
    >
      <Typography variant="body2" color="textSecondary">
        <time dateTime={entry.createdAt}>{format.shortDateTime(entry.createdAt)}</time>
      </Typography>
      <div>
        <Typography sx={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>
          {entry.notes || common.noData}
        </Typography>
        <Typography variant="body2" color="textSecondary" sx={{ overflowWrap: 'anywhere' }}>
          {t.status[entry.newStatus]} · {author}
        </Typography>
      </div>
    </Box>
  );
}

/**
 * El historial trae solo el id de quien hizo el cambio. Un administrador puede
 * pedir el nombre; a un técnico la API no se lo da.
 */
function useAuthor(userId: string | null, technician: Person | null): string {
  const t = useTranslation('orders');
  const me = useAppSelector((state) => state.auth.user);
  const known = [me, technician].find((person) => person && person.id === userId)?.fullName;
  const { data, isLoading } = useGetUserQuery(userId ?? '', {
    skip: !userId || Boolean(known) || me?.role !== 'ADMIN',
    // Varios renglones son de la misma persona: alcanza con pedirla una vez.
    refetchOnMountOrArgChange: false,
  });
  return known || data?.fullName || (isLoading ? '…' : t.otherUser);
}
