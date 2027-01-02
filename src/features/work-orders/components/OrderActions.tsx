import { useState } from 'react';
import { flushSync } from 'react-dom';
import { Box, Button } from '@mui/material';
import { useTranslation } from '../../../i18n/useTranslation';
import { canCancel, canDeliver, canEdit, NEXT_STATUSES } from '../domain/orderRules';
import type { NextStatus, OrderDetail, OrderStatus } from '../types';
import { CancelOrderDialog } from './CancelOrderDialog';
import { ChangeStatusDialog } from './ChangeStatusDialog';
import { DeliverOrderDialog } from './DeliverOrderDialog';
import { EditOrderDialog } from './EditOrderDialog';

type StatusActions = Partial<Record<OrderStatus, Partial<Record<NextStatus, string>>>>;

interface OrderActionsProps {
  order: OrderDetail;
  /** Se abre un diálogo: el aviso anterior ya no corresponde. */
  onStart: () => void;
  /** Otra persona cambió la orden mientras tanto. */
  onOutdated: () => void;
  /** La orden quedó cerrada, y los botones ya no están. */
  onFinished: () => void;
}

/** Lo que se puede hacer con la orden según su estado. Solo para quien puede modificarla. */
export function OrderActions({ order, onStart, onOutdated, onFinished }: OrderActionsProps) {
  const t = useTranslation('orders');
  const [target, setTarget] = useState<NextStatus | null>(null);
  const [delivering, setDelivering] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [editing, setEditing] = useState<'all' | 'labor' | null>(null);

  const statusActions: StatusActions = t.statusActions;
  const labelOf = (to: NextStatus) => statusActions[order.status]?.[to] ?? t.status[to];
  /** La primera es la principal. */
  const steps = NEXT_STATUSES[order.status].map((to) => ({
    label: labelOf(to),
    open: () => setTarget(to),
  }));
  if (canDeliver(order.status)) {
    steps.unshift({ label: t.deliver, open: () => setDelivering(true) });
  }

  return (
    <>
      {canEdit(order.status) && (
        <Box
          role="group"
          aria-label={t.thActions}
          sx={{ display: 'flex', flexWrap: 'wrap', gap: '12px 24px', mt: 3.25 }}
        >
          {steps.map(({ label, open }, index) => (
            <Button
              // Por posición: al cambiar de estado, el foco vuelve al botón que ocupa ese lugar.
              key={index}
              variant={index === 0 ? 'contained' : 'outlined'}
              onClick={() => {
                onStart();
                open();
              }}
            >
              {label}
            </Button>
          ))}
          <Button
            onClick={() => {
              onStart();
              setEditing('all');
            }}
          >
            {t.editOrder}
          </Button>
          {canCancel(order.status) && (
            <Button
              color="error"
              onClick={() => {
                onStart();
                setCancelling(true);
              }}
            >
              {t.cancelOrder}
            </Button>
          )}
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
            onOutdated();
          }}
        />
      )}
      {delivering && (
        <DeliverOrderDialog
          order={order}
          onClose={() => setDelivering(false)}
          onDelivered={() => {
            // Primero se cierra: si no, el diálogo retiene el foco.
            flushSync(() => setDelivering(false));
            onFinished();
          }}
          onOutdated={() => {
            setDelivering(false);
            onOutdated();
          }}
        />
      )}
      {cancelling && (
        <CancelOrderDialog
          order={order}
          onClose={() => setCancelling(false)}
          onCancelled={() => {
            flushSync(() => setCancelling(false));
            onFinished();
          }}
          onEditLabor={() => {
            setCancelling(false);
            setEditing('labor');
          }}
          onOutdated={() => {
            setCancelling(false);
            onOutdated();
          }}
        />
      )}
      {editing && (
        <EditOrderDialog
          order={order}
          focusLabor={editing === 'labor'}
          onClose={() => setEditing(null)}
          onOutdated={() => {
            setEditing(null);
            onOutdated();
          }}
        />
      )}
    </>
  );
}
