import { Alert, Box, Button } from '@mui/material';
import { useNotify } from '../../../components/Feedback/useNotify';
import { useTranslation } from '../../../i18n/useTranslation';
import { useCreateClientMutation, useGetClientsQuery } from '../api/clientsApi';
import type { Client } from '../types';
import { ClientForm, type ClientFields } from './ClientForm';
import { ClientSummary } from './ClientSearch';

interface CreateClientFormProps {
  /** Lo que se había buscado. */
  searched?: string;
  /** El cliente nuevo, o el que ya tenía ese DNI. */
  onDone: (client: Client) => void;
  onCancel: () => void;
  /** Qué se hace con el que ya tenía ese DNI. Si falta, usarlo. */
  existingLabel?: string;
}

/** Un nombre no tiene números; un DNI, sí, aunque también pueda llevar letras. */
const prefill = (searched = ''): Partial<ClientFields> => {
  const text = searched.trim();
  return /\d/.test(text) ? { dni: text } : { fullname: text };
};

/** Registra un cliente. Si el DNI ya existe, ofrece usar ese. */
export function CreateClientForm({
  searched,
  onDone,
  onCancel,
  existingLabel,
}: CreateClientFormProps) {
  const t = useTranslation('clients');
  const notify = useNotify();
  const [createClient, { isLoading }] = useCreateClientMutation();

  const onSave = async ({ fullname, dni, phone, email, address, notes }: ClientFields) => {
    const result = await createClient({
      fullname,
      dni,
      phone,
      // La API rechaza un correo vacío, y un '' no es lo mismo que no tener el dato.
      ...(email && { email }),
      ...(address && { address }),
      ...(notes && { notes }),
    });
    if (result.error) return result.error;
    notify(t.created);
    onDone(result.data);
    return undefined;
  };

  return (
    <ClientForm
      initial={prefill(searched)}
      submitLabel={t.create}
      isSaving={isLoading}
      onSave={onSave}
      onCancel={onCancel}
      renderTaken={(dni) => <ExistingClient dni={dni} label={existingLabel ?? t.useExisting} onUse={onDone} />}
    />
  );
}

interface ExistingClientProps {
  dni: string;
  label: string;
  onUse: (client: Client) => void;
}

function ExistingClient({ dni, label, onUse }: ExistingClientProps) {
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
