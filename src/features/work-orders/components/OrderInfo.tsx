import type { ComponentProps } from 'react';
import { Typography } from '@mui/material';
import { FactList } from '../../../components/Page/FactList';
import { useTranslation } from '../../../i18n/useTranslation';
import { freeText } from '../../../utils/freeText';
import { useFormat } from '../../../utils/useFormat';
import type { Order } from '../types';

/** Falla, diagnóstico y ficha. Un dato vacío lo dice. */
export function OrderInfo({ order }: { order: Order }) {
  const t = useTranslation('orders');
  const common = useTranslation('common');
  const format = useFormat();

  const facts: ComponentProps<typeof FactList>['facts'] = [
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

      <FactList facts={facts} />
    </>
  );
}
