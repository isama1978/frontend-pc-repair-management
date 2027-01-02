import { useLocation, useNavigate } from 'react-router-dom';
import { Box } from '@mui/material';
import { PageHeader } from '../../../components/Page/PageHeader';
import { useTranslation } from '../../../i18n/useTranslation';
import { CreateClientForm } from '../components/CreateClientForm';

/** Registra un cliente fuera de una orden. Al terminar abre su ficha. */
export function NewClientPage() {
  const t = useTranslation('clients');
  const navigate = useNavigate();
  const { state } = useLocation() as { state: { searched?: string } | null };

  const search = state?.searched ? `?${new URLSearchParams({ search: state.searched })}` : '';
  const showList = () => void navigate({ pathname: '/clients', search }, { replace: true });

  return (
    <Box sx={{ maxWidth: 640 }}>
      <PageHeader title={t.newClient} />
      <CreateClientForm
        searched={state?.searched}
        existingLabel={t.viewExisting}
        // Reemplaza al formulario: con "atrás" se registraría otra vez.
        onDone={({ id }) => void navigate(`/clients/${id}`, { replace: true })}
        onCancel={showList}
      />
    </Box>
  );
}
