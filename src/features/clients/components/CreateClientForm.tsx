import { useNotify } from '../../../components/Feedback/useNotify';
import { useTranslation } from '../../../i18n/useTranslation';
import { useCreateClientMutation } from '../api/clientsApi';
import type { Client } from '../types';
import { ClientForm, type ClientFields } from './ClientForm';
import { ExistingClient } from './ExistingClient';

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

  const initial = prefill(searched);
  return (
    <ClientForm
      initial={initial}
      focusOn={initial.fullname ? 'dni' : 'fullname'}
      submitLabel={t.create}
      isSaving={isLoading}
      onSave={onSave}
      onCancel={onCancel}
      renderTaken={(dni) => (
        <ExistingClient dni={dni} label={existingLabel ?? t.useExisting} onUse={onDone} />
      )}
    />
  );
}
