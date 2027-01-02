import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { RowLink } from '../../../components/Page/RowLink';
import { useTranslation } from '../../../i18n/useTranslation';
import type { Client } from '../types';
import { ClientSummary } from './ClientSearch';

/** Tabla en escritorio; en pantallas angostas, filas apiladas con los mismos datos. */
export function ClientList({ clients }: { clients: Client[] }) {
  const theme = useTheme();
  const isWide = useMediaQuery(theme.breakpoints.up('md'));
  return isWide ? <ClientsTable clients={clients} /> : <StackedClients clients={clients} />;
}

function ClientsTable({ clients }: { clients: Client[] }) {
  const t = useTranslation('clients');
  const common = useTranslation('common');
  const optional = (value: string | null) =>
    value || (
      <Box component="span" sx={{ color: 'text.secondary' }}>
        {common.noData}
      </Box>
    );
  return (
    <Table sx={{ tableLayout: 'fixed', '& td': { overflowWrap: 'anywhere' } }}>
      <TableHead>
        <TableRow>
          <TableCell sx={{ width: '32%' }}>{t.thName}</TableCell>
          <TableCell sx={{ width: '18%' }}>{t.dni}</TableCell>
          <TableCell sx={{ width: '18%' }}>{t.phone}</TableCell>
          <TableCell sx={{ width: '32%' }}>{t.email}</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {clients.map((client) => (
          <TableRow key={client.id} hover sx={{ position: 'relative' }}>
            <TableCell>
              <RowLink to={`/clients/${client.id}`}>{client.fullname}</RowLink>
            </TableCell>
            <TableCell>{client.dni}</TableCell>
            <TableCell>{optional(client.phone)}</TableCell>
            <TableCell>{optional(client.email)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function StackedClients({ clients }: { clients: Client[] }) {
  const t = useTranslation('clients');
  return (
    <Box
      component="ul"
      aria-label={t.title}
      sx={{ listStyle: 'none', m: 0, p: 0, borderTop: 1, borderColor: 'text.secondary' }}
    >
      {clients.map((client) => (
        <Box
          component="li"
          key={client.id}
          sx={{
            position: 'relative',
            py: 2,
            borderBottom: 1,
            borderColor: 'divider',
            overflowWrap: 'anywhere',
          }}
        >
          <ClientSummary client={client} to={`/clients/${client.id}`} />
          <Typography variant="body2" color="textSecondary">
            {client.email || t.noEmail}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}
