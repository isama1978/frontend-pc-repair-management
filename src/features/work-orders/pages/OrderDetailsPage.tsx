import { useParams } from 'react-router-dom';
import {
  Alert,
  Box,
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
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import { useAppSelector } from '../../../app/hooks';
import { DataState, type QueryState } from '../../../components/Feedback/DataState';
import { useNotify } from '../../../components/Feedback/useNotify';
import { useErrorMessage } from '../../../config/useErrorMessage';
import { useTranslation } from '../../../i18n/useTranslation';
import { useFormat } from '../../../utils/useFormat';
import {
  useGetOrderHistoryQuery,
  useGetOrderQuery,
  useRemoveOrderPartMutation,
} from '../api/workOrdersApi';
import { AddPartForm } from '../components/AddPartForm';
import { ChangeStatusForm } from '../components/ChangeStatusForm';
import { OrderProgress } from '../components/OrderProgress';
import { canChangeParts, canModifyOrder, NEXT_STATUSES } from '../domain/orderRules';
import type { OrderDetail, OrderHistoryEntry } from '../types';

/**
 * Versión provisoria: usa el contrato real, pero todavía no el diseño aprobado.
 * Editar, entregar y cancelar se agregan en HU-13, HU-16 y HU-17.
 */
export function OrderDetailsPage() {
  const { id = '' } = useParams<{ id: string }>();
  const order = useGetOrderQuery(id);
  // Se pide junto con la orden, sin esperarla.
  const history = useGetOrderHistoryQuery(id);

  return (
    <DataState query={order}>
      {(data) => <OrderDetails order={data} history={history} />}
    </DataState>
  );
}

interface OrderDetailsProps {
  order: OrderDetail;
  history: QueryState<OrderHistoryEntry[]>;
}

function OrderDetails({ order, history }: OrderDetailsProps) {
  const user = useAppSelector((state) => state.auth.user);
  const t = useTranslation('orders');
  const common = useTranslation('common');
  const format = useFormat();
  const errorMessage = useErrorMessage();
  const notify = useNotify();
  const [removePart, removal] = useRemoveOrderPartMutation();

  const onRemovePart = async (orderPartId: string) => {
    const result = await removePart({ id: order.id, orderPartId });
    if (!result.error) notify(t.partRemoved);
  };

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
    <Grid container spacing={5}>
      <Grid size={12}>
        <Typography variant="h2" component="h1">
          {t.orderDetailTitle} {order.folio} · {t.status[order.status]}
        </Typography>
        {!canModify && (
          <Alert severity="info" sx={{ mt: 2 }}>
            {t.readOnly}
          </Alert>
        )}
      </Grid>

      {order.status !== 'CANCELADO' && (
        <Grid size={12}>
          <OrderProgress status={order.status} />
        </Grid>
      )}

      <Grid size={{ xs: 12, md: 8 }}>
        <Box sx={{ mb: 5 }}>
          <Grid container spacing={2} component="dl" sx={{ m: 0 }}>
            {facts.map(([label, value]) => (
              <Grid key={label} size={{ xs: 12, sm: 6 }}>
                <Typography component="dt" variant="body2" color="textSecondary">
                  {label}
                </Typography>
                <Typography component="dd" sx={{ m: 0 }}>
                  {value || common.noData}
                </Typography>
              </Grid>
            ))}
          </Grid>
        </Box>

        <section>
          <Typography variant="h3" component="h2" sx={{ mb: 2 }}>
            {t.orderPartsTitle}
          </Typography>

          {partsEnabled && <AddPartForm orderId={order.id} />}
          {removal.error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              {errorMessage(removal.error)}
            </Alert>
          )}

          {order.parts.length === 0 ? (
            <Typography color="textSecondary">{t.noParts}</Typography>
          ) : (
            <TableContainer>
              <Table>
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
                      <TableCell>{part.partName ?? common.noData}</TableCell>
                      <TableCell align="right">{part.quantity}</TableCell>
                      <TableCell align="right">{format.money(part.unitPrice)}</TableCell>
                      <TableCell align="right">{format.money(part.subtotal)}</TableCell>
                      {partsEnabled && (
                        <TableCell align="center">
                          <IconButton
                            color="error"
                            aria-label={`${t.removePart}: ${part.partName ?? ''}`}
                            disabled={removal.isLoading}
                            onClick={() => void onRemovePart(part.id)}
                          >
                            <DeleteOutlined fontSize="small" />
                          </IconButton>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}
        </section>
      </Grid>

      <Grid size={{ xs: 12, md: 4 }}>
        <Paper sx={{ p: 3.5, mb: 5 }}>
          <Typography variant="h3" component="h2" gutterBottom>
            {t.summaryTitle}
          </Typography>
          <Typography variant="body2" color="textSecondary">
            {t.laborCost}: {format.money(order.laborCost)}
          </Typography>
          <Divider sx={{ my: 2 }} />
          <Typography variant="body2" color="textSecondary">
            {t.thTotal}
          </Typography>
          <Typography variant="amount" component="p" sx={{ mt: 1 }}>
            {format.money(order.totalAmount)}
          </Typography>
        </Paper>

        {canModify && NEXT_STATUSES[order.status].length > 0 && (
          // La clave reinicia el formulario cuando cambia el estado.
          <ChangeStatusForm key={order.status} order={order} />
        )}

        <section>
          <Typography variant="h3" component="h2" sx={{ mb: 2 }}>
            {t.historyTitle}
          </Typography>
          <DataState query={history}>
            {(entries) =>
              entries.map((entry) => (
                <Box key={entry.id} sx={{ mb: 2 }}>
                  <Typography variant="caption" color="textSecondary">
                    {format.dateTime(entry.createdAt)} · {t.status[entry.newStatus]}
                  </Typography>
                  <Typography variant="body2">{entry.notes}</Typography>
                </Box>
              ))
            }
          </DataState>
        </section>
      </Grid>
    </Grid>
  );
}
