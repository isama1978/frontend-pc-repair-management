import { useState } from 'react';
import { Alert, Box, Button } from '@mui/material';
import { useTranslation } from '../../../i18n/useTranslation';
import { canEdit, NEXT_STATUSES } from '../domain/orderRules';
import type { NextStatus, Order, OrderStatus } from '../types';
import { ChangeStatusDialog } from './ChangeStatusDialog';
import { EditOrderDialog } from './EditOrderDialog';

type StatusActions = Partial<Record<OrderStatus, Partial<Record<NextStatus, string>>>>;

/** Lo que se puede hacer con la orden según su estado. Solo para quien puede modificarla. */
export function OrderActions({ order }: { order: Order }) {
  const t = useTranslation('orders');
  const [target, setTarget] = useState<NextStatus | null>(null);
  const [editing, setEditing] = useState(false);
  const [outdated, setOutdated] = useState(false);

  const statusActions: StatusActions = t.statusActions;
  const labelOf = (to: NextStatus) => statusActions[order.status]?.[to] ?? t.status[to];
  const targets = NEXT_STATUSES[order.status];

  return (
    <>
      {outdated && (
        <Alert severity="warning" sx={{ mt: 3, maxWidth: 600 }}>
          {t.orderOutdated}
        </Alert>
      )}
      {canEdit(order.status) && (
        <Box
          role="group"
          aria-label={t.thActions}
          sx={{ display: 'flex', flexWrap: 'wrap', gap: '12px 24px', mt: 3.25 }}
        >
          {targets.map((to, index) => (
            <Button
              // Por posición: al cambiar de estado, el foco vuelve al botón que ocupa ese lugar.
              key={index}
              // Con la orden lista, lo habitual es entregarla, no volver atrás.
              variant={index === 0 && order.status !== 'LISTO' ? 'contained' : 'outlined'}
              onClick={() => {
                setOutdated(false);
                setTarget(to);
              }}
            >
              {labelOf(to)}
            </Button>
          ))}
          <Button
            onClick={() => {
              setOutdated(false);
              setEditing(true);
            }}
          >
            {t.editOrder}
          </Button>
        </Box>
      )}
      {target && (
        <ChangeStatusDialog
          order={order}
          target={target}
          title={labelOf(target)}
          onClose={() => setTarget(null)}
          onOutdated={() => {
            setTarget(null);
            setOutdated(true);
          }}
        />
      )}
      {editing && (
        <EditOrderDialog
          order={order}
          onClose={() => setEditing(false)}
          onOutdated={() => {
            setEditing(false);
            setOutdated(true);
          }}
        />
      )}
    </>
  );
}
