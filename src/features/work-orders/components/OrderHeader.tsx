import type { ReactNode } from 'react';
import { Alert, Box, Typography } from '@mui/material';
import { useTranslation } from '../../../i18n/useTranslation';
import { visuallyHidden } from '../../../utils/visuallyHidden';
import { isLaptop } from '../domain/orderRules';
import type { Order } from '../types';
import { LaptopDrawing } from './LaptopDrawing';

interface OrderHeaderProps {
  order: Order;
  /** Sin acciones, avisa que la orden es solo de lectura. */
  actions?: ReactNode;
}

/** Folio, equipo, cliente y acciones, con el dibujo del equipo si hay lugar. */
export function OrderHeader({ order, actions }: OrderHeaderProps) {
  const t = useTranslation('orders');
  const { client, equipmentType, technician } = order;

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <Box sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
        <Typography variant="folioLarge" component="p" sx={{ color: 'brand.accent' }}>
          <Box component="span" sx={visuallyHidden}>
            {t.orderDetailTitle}{' '}
          </Box>
          {order.folio}
        </Typography>
        <Typography variant="h2" component="h1" sx={{ mt: 2.5, mb: 0.75 }}>
          {[order.brand, order.model].filter(Boolean).join(' ')}
        </Typography>
        <Typography variant="lead" color="textSecondary">
          {client.fullName ? t.equipmentOf(equipmentType, client.fullName) : equipmentType}
        </Typography>
        {actions ?? (
          <Alert severity="info" sx={{ mt: 3, maxWidth: 600 }}>
            {technician ? t.readOnly(technician.fullName) : t.readOnlyUnassigned}
          </Alert>
        )}
      </Box>
      {isLaptop(equipmentType) && (
        <Box sx={{ display: { xs: 'none', md: 'block' }, flex: '0 1 420px' }}>
          <LaptopDrawing />
        </Box>
      )}
    </Box>
  );
}
