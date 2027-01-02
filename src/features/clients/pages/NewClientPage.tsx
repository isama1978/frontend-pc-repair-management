import { useLocation, useNavigate } from 'react-router-dom';
import { Box } from '@mui/material';
import { PageHeader } from '../../../components/Page/PageHeader';
import { useTranslation } from '../../../i18n/useTranslation';
import { CreateClientForm } from '../components/CreateClientForm';

/** Registra un cliente fuera de una orden. Al terminar lo muestra en el listado. */
export function NewClientPage() {
  const t = useTranslation('clients');
  const navigate = useNavigate();
  const { state } = useLocation() as { state: { searched?: string } | null };

  // Reemplaza al formulario: con "atrás" se registraría otra vez.
  const showList = (search = '') =>
    void navigate(
      { pathname: '/clients', search: search && `?${new URLSearchParams({ search })}` },
      { replace: true },
    );

  return (
    <Box sx={{ maxWidth: 640 }}>
      <PageHeader title={t.newClient} />
      <CreateClientForm
        searched={state?.searched}
        existingLabel={t.viewExisting}
        onDone={({ dni }) => showList(dni)}
        onCancel={() => showList(state?.searched)}
      />
    </Box>
  );
}
