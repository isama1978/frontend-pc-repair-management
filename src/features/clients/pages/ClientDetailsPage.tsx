import { Link, useNavigate, useParams } from 'react-router-dom';
import { Box, Button, Skeleton, Typography } from '@mui/material';
import { DataState } from '../../../components/Feedback/DataState';
import { MessagePage } from '../../../components/Feedback/MessagePage';
import { FactList } from '../../../components/Page/FactList';
import { useTranslation } from '../../../i18n/useTranslation';
import { useEditMode } from '../../../utils/useEditMode';
import { isClientMissing, useGetClientQuery } from '../api/clientsApi';
import { ClientOrders } from '../components/ClientOrders';
import { EditClientForm } from '../components/EditClientForm';
import type { Client } from '../types';

export function ClientDetailsPage() {
  const { id = '' } = useParams<{ id: string }>();
  const t = useTranslation('clients');
  const client = useGetClientQuery(id);

  if (isClientMissing(client.error)) {
    return (
      <MessagePage
        title={t.notFoundTitle}
        description={t.notFoundDescription}
        link={{ to: '/clients', label: t.goToClients }}
      />
    );
  }
  return (
    <DataState query={{ ...client, data: client.currentData }} skeleton={<ClientSkeleton />}>
      {(data) => <ClientDetails key={data.id} client={data} />}
    </DataState>
  );
}

function ClientDetails({ client }: { client: Client }) {
  const t = useTranslation('clients');
  const navigate = useNavigate();
  const { isEditing, titleRef, openEdit, closeEdit } = useEditMode();

  if (isEditing) {
    return (
      <Box sx={{ maxWidth: 640 }}>
        <Typography variant="h2" component="h1" sx={{ mb: 4 }}>
          {t.edit}
        </Typography>
        <EditClientForm
          client={client}
          onDone={closeEdit}
          onCancel={closeEdit}
          onViewOther={({ id }) => void navigate(`/clients/${id}`, { replace: true })}
        />
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 5 }}>
      <div>
        <Typography
          ref={titleRef}
          tabIndex={-1}
          variant="h2"
          component="h1"
          sx={{ overflowWrap: 'anywhere', outline: 'none' }}
        >
          {client.fullname}
        </Typography>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2, mt: 3 }}>
          <Button component={Link} to={`/orders/new?clientId=${client.id}`} variant="contained">
            {t.newOrder}
          </Button>
          <Button onClick={openEdit}>{t.edit}</Button>
        </Box>
      </div>
      <FactList
        columns={{
          xs: 'minmax(0, 1fr)',
          sm: 'repeat(2, minmax(0, 1fr))',
          lg: 'repeat(3, minmax(0, 1fr))',
        }}
        facts={[
          [t.dni, client.dni],
          [t.phone, client.phone],
          [t.email, client.email],
          [t.address, client.address],
          [t.notes, client.notes],
        ]}
      />
      <ClientOrders dni={client.dni} />
    </Box>
  );
}

function ClientSkeleton() {
  return (
    <>
      <Skeleton variant="rectangular" height={48} sx={{ maxWidth: 360, mb: 3 }} />
      <Skeleton variant="rectangular" height={48} sx={{ maxWidth: 280, mb: 5 }} />
      <Skeleton variant="rectangular" height={120} sx={{ mb: 5 }} />
      <Skeleton variant="rectangular" height={240} />
    </>
  );
}
