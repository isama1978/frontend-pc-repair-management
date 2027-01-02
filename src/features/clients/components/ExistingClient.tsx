import { Alert, Box, Button } from '@mui/material';
import { useTranslation } from '../../../i18n/useTranslation';
import { useGetClientsQuery } from '../api/clientsApi';
import type { Client } from '../types';
import { ClientSummary } from './ClientSearch';

interface ExistingClientProps {
  dni: string;
  label: string;
  onUse: (client: Client) => void;
}

/** El que ya tiene ese DNI, y qué hacer con él. */
export function ExistingClient({ dni, label, onUse }: ExistingClientProps) {
  const t = useTranslation('clients');
  const { currentData } = useGetClientsQuery({ dni });
  const client = currentData?.items[0];
  if (!client) return null;
  return (
    <Alert severity="info">
      <Box sx={{ mb: 1 }}>{t.alreadyExists}</Box>
      <ClientSummary client={client} />
      <Button onClick={() => onUse(client)} sx={{ ml: -1, mt: 0.5 }}>
        {label}
      </Button>
    </Alert>
  );
}
