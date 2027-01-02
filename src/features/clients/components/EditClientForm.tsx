import { useState } from 'react';
import { useNotify } from '../../../components/Feedback/useNotify';
import { useTranslation } from '../../../i18n/useTranslation';
import { useUpdateClientMutation } from '../api/clientsApi';
import { clientChanges, toClientEdit } from '../domain/clientEdit';
import type { Client } from '../types';
import { ClientForm, type ClientFields } from './ClientForm';
import { ExistingClient } from './ExistingClient';

interface EditClientFormProps {
  client: Client;
  /** Guardado, o sin nada que guardar. */
  onDone: () => void;
  onCancel: () => void;
  /** Ver al que ya tenía el DNI escrito. */
  onViewOther: (client: Client) => void;
}

export function EditClientForm({ client, onDone, onCancel, onViewOther }: EditClientFormProps) {
  const t = useTranslation('clients');
  const notify = useNotify();
  // Se compara con lo que había al abrir, aunque el cliente se recargue por detrás.
  const [opened] = useState(client);
  const [updateClient, { isLoading }] = useUpdateClientMutation();

  const onSave = async (fields: ClientFields) => {
    const data = clientChanges(opened, fields);
    if (Object.keys(data).length > 0) {
      const result = await updateClient({ id: opened.id, data });
      if (result.error) return result.error;
      notify(t.changesSaved);
    }
    onDone();
    return undefined;
  };

  return (
    <ClientForm
      initial={toClientEdit(opened)}
      submitLabel={t.saveChanges}
      isSaving={isLoading}
      onSave={onSave}
      onCancel={onCancel}
      renderTaken={(dni) => <ExistingClient dni={dni} label={t.viewExisting} onUse={onViewOther} />}
    />
  );
}
