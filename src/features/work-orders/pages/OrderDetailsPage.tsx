import React from 'react';
import { useParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Divider,
  Grid,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import { useAppSelector } from '../../../app/hooks';
import { uiDictionaries } from '../../../config/i18nDictionaries';
import { useErrorMessage } from '../../../config/useErrorMessage';
import {
  useGetOrderHistoryQuery,
  useGetOrderQuery,
  useRemoveOrderPartMutation,
} from '../api/workOrdersApi';
import { AddPartForm } from '../components/AddPartForm';
import { ChangeStatusForm } from '../components/ChangeStatusForm';
import { canChangeParts, canModifyOrder, NEXT_STATUSES } from '../domain/orderRules';

/**
 * Versión provisoria: usa el contrato real, pero todavía no el diseño aprobado.
 * Editar, entregar y cancelar se agregan en HU-13, HU-16 y HU-17.
 */
export const OrderDetailsPage: React.FC = () => {
  const { id = '' } = useParams<{ id: string }>();
  const language = useAppSelector((state) => state.ui.language);
  const user = useAppSelector((state) => state.auth.user);
  const t = uiDictionaries[language].orders;
  const errorMessage = useErrorMessage();

  const { data: order, error, refetch } = useGetOrderQuery(id);
  const history = useGetOrderHistoryQuery(id);
  const [removePart, removal] = useRemoveOrderPartMutation();

  if (error) {
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" onClick={() => void refetch()}>
            {t.retryBtn}
          </Button>
        }
      >
        {errorMessage(error)}
      </Alert>
    );
  }
  if (!order) {
    return <Typography sx={{ p: 3 }}>{t.loading}</Typography>;
  }

  const canModify = canModifyOrder(user, order);
  const partsEnabled = canModify && canChangeParts(order.status);

  const facts = [
    [t.client, order.client.fullName],
    [t.technician, order.technician?.fullName],
    [t.equipment, [order.equipmentType, order.brand, order.model].filter(Boolean).join(' ')],
    [t.serialNumber, order.serialNumber],
    [t.aestheticCondition, order.aestheticCondition],
    [t.reportedFailure, order.reportedFailure],
    [t.technicalDiagnosis, order.technicalDiagnosis],
  ];

  return (
    <Grid container spacing={3}>
      <Grid size={12}>
        <Typography variant="h5" component="h1" sx={{ fontWeight: 'bold' }}>
          {t.orderDetailTitle} {order.folio} · {t.status[order.status]}
        </Typography>
        {!canModify && (
          <Alert severity="info" sx={{ mt: 2 }}>
            {t.readOnly}
          </Alert>
        )}
      </Grid>

      <Grid size={{ xs: 12, md: 8 }}>
        <Paper elevation={2} sx={{ p: 3, mb: 3 }}>
          <Grid container spacing={2} component="dl" sx={{ m: 0 }}>
            {facts.map(([label, value]) => (
              <Grid key={label} size={{ xs: 12, sm: 6 }}>
                <Typography component="dt" variant="subtitle2" color="text.secondary">
                  {label}
                </Typography>
                <Typography component="dd" sx={{ m: 0 }}>
                  {value || t.noData}
                </Typography>
              </Grid>
            ))}
          </Grid>
        </Paper>

        <Paper elevation={2} sx={{ p: 3 }}>
          <Typography variant="h6" component="h2">
            {t.orderPartsTitle}
          </Typography>
          <Divider sx={{ my: 2 }} />

          {partsEnabled && <AddPartForm orderId={order.id} />}
          {removal.error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {errorMessage(removal.error)}
            </Alert>
          )}

          {order.parts.length === 0 ? (
            <Typography color="text.secondary">{t.noParts}</Typography>
          ) : (
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>{t.thPart}</TableCell>
                    <TableCell align="right">{t.quantity}</TableCell>
                    <TableCell align="right">{t.thPrice}</TableCell>
                    <TableCell align="right">{t.thSubtotal}</TableCell>
                    {partsEnabled && <TableCell align="center">{t.thActions}</TableCell>}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {order.parts.map((part) => (
                    <TableRow key={part.id}>
                      <TableCell>{part.partName ?? t.noData}</TableCell>
                      <TableCell align="right">{part.quantity}</TableCell>
                      <TableCell align="right">${part.unitPrice}</TableCell>
                      <TableCell align="right">${part.subtotal}</TableCell>
                      {partsEnabled && (
                        <TableCell align="center">
                          <IconButton
                            color="error"
                            aria-label={`${t.removePart}: ${part.partName ?? ''}`}
                            disabled={removal.isLoading}
                            onClick={() => void removePart({ id: order.id, orderPartId: part.id })}
                          >
                            <DeleteIcon />
                          </IconButton>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </Paper>
      </Grid>

      <Grid size={{ xs: 12, md: 4 }}>
        <Paper elevation={2} sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" component="h2" gutterBottom>
            {t.summaryTitle}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {t.laborCost}: ${order.laborCost}
          </Typography>
          <Divider sx={{ my: 1 }} />
          <Typography variant="h5" component="p" sx={{ fontWeight: 'bold' }}>
            {t.thTotal}: ${order.totalAmount}
          </Typography>
        </Paper>

        {canModify && NEXT_STATUSES[order.status].length > 0 && (
          // La clave reinicia el formulario cuando cambia el estado.
          <ChangeStatusForm key={order.status} order={order} />
        )}

        <Paper elevation={2} sx={{ p: 3 }}>
          <Typography variant="h6" component="h2">
            {t.historyTitle}
          </Typography>
          <Divider sx={{ my: 1 }} />
          {history.error && <Alert severity="error">{errorMessage(history.error)}</Alert>}
          {history.data?.map((entry) => (
            <Box key={entry.id} sx={{ mb: 2 }}>
              <Typography variant="caption" color="text.secondary">
                {new Date(entry.createdAt).toLocaleString(language)} · {t.status[entry.newStatus]}
              </Typography>
              <Typography variant="body2">{entry.notes}</Typography>
            </Box>
          ))}
        </Paper>
      </Grid>
    </Grid>
  );
};
