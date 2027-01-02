import { Box, Button, ListItemButton, Skeleton, TextField, Typography } from '@mui/material';
import { DataState } from '../../../components/Feedback/DataState';
import { RowLink } from '../../../components/Page/RowLink';
import { useTranslation } from '../../../i18n/useTranslation';
import { useClientSearch } from '../api/useClientSearch';
import type { Client } from '../types';

interface ClientSearchProps {
  /** Lo escrito lo guarda la pantalla: así se conserva al volver. */
  text: string;
  onTextChange: (text: string) => void;
  onChoose: (client: Client) => void;
  /** No está: registrarlo con lo ya escrito. */
  onCreate: () => void;
}

/** Busca por nombre o DNI y deja elegir uno. */
export function ClientSearch({ text, onTextChange, onChoose, onCreate }: ClientSearchProps) {
  const t = useTranslation('clients');
  const { enabled, ...query } = useClientSearch(text);

  return (
    <div role="search">
      <TextField
        id="clientSearch"
        type="search"
        label={t.search}
        helperText={t.searchHelp}
        value={text}
        onChange={(event) => onTextChange(event.target.value)}
        autoFocus
        autoComplete="off"
        sx={{ mb: 3 }}
      />
      {enabled && (
        <DataState query={query} skeleton={<Skeleton variant="rectangular" height={144} />}>
          {({ clients, hasMore }) => (
            <Box aria-busy={query.isFetching} sx={{ opacity: query.isFetching ? 0.6 : 1 }}>
              {clients.length === 0 ? (
                <div role="status">
                  <Typography variant="lead" sx={{ mb: 1 }}>
                    {t.noMatches}
                  </Typography>
                  <Typography color="textSecondary">{t.checkAccents}</Typography>
                </div>
              ) : (
                <>
                  <ClientOptions clients={clients} onChoose={onChoose} />
                  {hasMore && (
                    <Typography color="textSecondary" sx={{ mt: 2 }}>
                      {t.moreMatches}
                    </Typography>
                  )}
                </>
              )}
              {/* También con resultados: pueden ser homónimos. */}
              <Button variant="outlined" onClick={onCreate} sx={{ mt: 3 }}>
                {t.create}
              </Button>
            </Box>
          )}
        </DataState>
      )}
    </div>
  );
}

interface ClientOptionsProps {
  clients: Client[];
  onChoose: (client: Client) => void;
}

function ClientOptions({ clients, onChoose }: ClientOptionsProps) {
  const t = useTranslation('clients');
  return (
    <Box
      component="ul"
      aria-label={t.matches}
      sx={{ listStyle: 'none', m: 0, p: 0, borderTop: 1, borderColor: 'text.secondary' }}
    >
      {clients.map((client) => (
        <Box component="li" key={client.id} sx={{ borderBottom: 1, borderColor: 'divider' }}>
          <ListItemButton
            component="button"
            onClick={() => onChoose(client)}
            sx={{ width: '100%', px: 1, py: 1.5, textAlign: 'left' }}
          >
            <ClientSummary client={client} />
          </ListItemButton>
        </Box>
      ))}
    </Box>
  );
}

/** Nombre, DNI y teléfono: alcanzan para distinguir homónimos. */
export function ClientSummary({ client, to }: { client: Client; to?: string }) {
  const t = useTranslation('clients');
  return (
    <Box component="span" sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
      {to ? (
        <RowLink to={to}>{client.fullname}</RowLink>
      ) : (
        <Typography component="span" variant="subtitle1" sx={{ display: 'block' }}>
          {client.fullname}
        </Typography>
      )}
      <Typography component="span" variant="body2" color="textSecondary" sx={{ display: 'block' }}>
        {t.dni} {client.dni} · {client.phone ? `${t.phoneShort} ${client.phone}` : t.noPhone}
      </Typography>
    </Box>
  );
}
