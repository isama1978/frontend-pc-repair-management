import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Box, Button, Paper, Skeleton, Typography } from '@mui/material';
import { DataState } from '../../../components/Feedback/DataState';
import { PageHeader } from '../../../components/Page/PageHeader';
import { useTranslation } from '../../../i18n/useTranslation';
import { isApiError } from '../../../services/apiError';
import { useGetClientQuery } from '../../clients/api/clientsApi';
import { CreateClientForm } from '../../clients/components/CreateClientForm';
import { ClientSearch, ClientSummary } from '../../clients/components/ClientSearch';
import { EquipmentForm } from '../components/EquipmentForm';
import { EMPTY_ORDER, newOrderSchema, type NewOrderFields } from '../domain/newOrder';

/** `INVALID_ID`: lo que figura en la dirección ni siquiera es un id. */
const NOT_FOUND_CODES = ['CLIENT_NOT_FOUND', 'INVALID_ID'];

/**
 * Dos pasos: cliente y equipo. El cliente elegido queda en la dirección
 * (`?clientId=`): "atrás" vuelve a la búsqueda y otra pantalla puede traerlo ya elegido.
 */
export function NewOrderPage() {
  const t = useTranslation('orders');
  const [params, setParams] = useSearchParams();
  const clientId = params.get('clientId') ?? '';
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState('');
  const form = useForm<NewOrderFields>({
    resolver: zodResolver(newOrderSchema),
    defaultValues: EMPTY_ORDER,
    shouldFocusError: false,
  });
  const client = useGetClientQuery(clientId, { skip: !clientId });

  const isMissing =
    !!clientId && isApiError(client.error) && NOT_FOUND_CODES.includes(client.error.code);
  const isChoosing = !clientId || isMissing;
  const isCreating = isChoosing && params.has('newClient');

  // Al elegir desaparece el botón que tenía el foco: sigue en el título del paso nuevo.
  const stepTitle = useRef<HTMLHeadingElement>(null);
  const lastClientId = useRef(clientId);
  useEffect(() => {
    if (clientId && clientId !== lastClientId.current) stepTitle.current?.focus();
    lastClientId.current = clientId;
  }, [clientId]);

  return (
    <Box sx={{ maxWidth: 640 }}>
      <PageHeader title={t.newOrder} />
      <Typography
        ref={stepTitle}
        tabIndex={-1}
        variant="h3"
        component="h2"
        sx={{ mb: 2, outline: 'none' }}
      >
        {isCreating ? t.newClientStep : isChoosing ? t.clientStep : t.equipmentStep}
      </Typography>

      {isChoosing ? (
        <>
          {isMissing && (
            <Alert severity="warning" sx={{ mb: 3 }}>
              {t.clientMissing}
            </Alert>
          )}
          {isCreating ? (
            <CreateClientForm
              searched={searchText}
              // Reemplaza al formulario en el historial: "atrás" vuelve a la búsqueda.
              onDone={({ id }) => setParams({ clientId: id }, { replace: true })}
              onCancel={() => setParams({}, { replace: true })}
            />
          ) : (
            <ClientSearch
              text={searchText}
              onTextChange={setSearchText}
              onChoose={({ id }) => setParams({ clientId: id })}
              onCreate={() => setParams({ newClient: '1' })}
            />
          )}
        </>
      ) : (
        <DataState
          query={{ ...client, data: client.currentData }}
          skeleton={<Skeleton variant="rectangular" height={88} />}
        >
          {(chosen) => (
            <>
              <Paper
                component="section"
                aria-label={t.client}
                sx={{
                  p: 2.5,
                  mb: 4,
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 2,
                }}
              >
                <ClientSummary client={chosen} />
                <Button onClick={() => setParams({})}>{t.changeClient}</Button>
              </Paper>
              <EquipmentForm
                clientId={chosen.id}
                form={form}
                // Reemplaza al formulario: con "atrás" se crearía otra orden.
                onCreated={({ id }) =>
                  void navigate(`/orders/${id}`, { replace: true, state: { created: true } })
                }
              />
            </>
          )}
        </DataState>
      )}
    </Box>
  );
}
