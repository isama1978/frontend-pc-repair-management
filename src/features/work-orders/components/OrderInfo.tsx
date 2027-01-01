import { Box, Typography } from '@mui/material';
import { useTranslation } from '../../../i18n/useTranslation';
import { useFormat } from '../../../utils/useFormat';
import type { Order } from '../types';

/** Conserva los renglones escritos y corta las palabras larguísimas. */
const freeText = { whiteSpace: 'pre-line', overflowWrap: 'anywhere' } as const;

/** Falla, diagnóstico y ficha. Un dato vacío lo dice. */
export function OrderInfo({ order }: { order: Order }) {
  const t = useTranslation('orders');
  const common = useTranslation('common');
  const format = useFormat();

  const facts = [
    [t.client, order.client.fullName],
    [t.technician, order.technician?.fullName],
    [t.serialNumber, order.serialNumber],
    [t.aestheticCondition, order.aestheticCondition],
    [t.thReceived, format.dateTime(order.createdAt)],
    order.status === 'ENTREGADO'
      ? [t.deliveredAt, order.deliveredAt && format.dateTime(order.deliveredAt)]
      : [t.deliveryDate, order.deliveryDate && format.day(order.deliveryDate)],
  ];

  return (
    <>
      <section>
        <Typography variant="h3" component="h2" sx={{ mb: 1 }}>
          {t.failureTitle}
        </Typography>
        <Typography variant="lead" sx={{ mb: 1.25, ...freeText }}>
          {order.reportedFailure}
        </Typography>
        <Typography variant="lead" color="textSecondary" sx={freeText}>
          {order.technicalDiagnosis || `${t.technicalDiagnosis}: ${common.noData}`}
        </Typography>
      </section>

      <Box
        component="dl"
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
          gap: '16px 24px',
          m: 0,
        }}
      >
        {facts.map(([label, value]) => (
          <div key={label}>
            <Typography component="dt" variant="body2" color="textSecondary">
              {label}
            </Typography>
            <Typography component="dd" sx={{ m: 0, mt: 0.25, ...freeText }}>
              {value || common.noData}
            </Typography>
          </div>
        ))}
      </Box>
    </>
  );
}
