import { Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Link,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useTranslation } from '../../../i18n/useTranslation';
import { useFormat } from '../../../utils/useFormat';
import { isUnquoted } from '../domain/orderRules';
import type { Order } from '../types';
import { OrderStatusCell } from './OrderProgress';

/** Tabla en escritorio; en pantallas angostas, filas apiladas con los mismos datos. */
export function OrderList({ orders }: { orders: Order[] }) {
  const theme = useTheme();
  const isWide = useMediaQuery(theme.breakpoints.up('md'));
  return isWide ? <OrdersTable orders={orders} /> : <StackedOrders orders={orders} />;
}

/**
 * Nombre del equipo, con el enlace a la orden. El enlace cubre toda la fila, que
 * tiene que ser `position: relative`: así sirve también para abrir otra pestaña.
 */
function Equipment({ order }: { order: Order }) {
  return (
    <>
      <Link
        component={RouterLink}
        to={`/orders/${order.id}`}
        variant="subtitle1"
        underline="none"
        sx={{
          color: 'text.primary',
          overflowWrap: 'anywhere',
          '&::after': { content: '""', position: 'absolute', inset: 0 },
          '&:focus-visible': { outline: 'none' },
          '&:focus-visible::after': {
            // Con aire a los lados, para no pisar el folio ni el total.
            inset: '0 -8px',
            outline: '2px solid',
            outlineColor: 'brand.accent',
            outlineOffset: -2,
          },
        }}
      >
        {[order.brand, order.model].filter(Boolean).join(' ')}
      </Link>
      <Typography variant="body2" color="textSecondary">
        {order.equipmentType}
      </Typography>
    </>
  );
}

function Folio({ order }: { order: Order }) {
  return (
    <Typography variant="folio" sx={{ color: 'brand.accent' }}>
      {order.folio}
    </Typography>
  );
}

function Received({ order }: { order: Order }) {
  const format = useFormat();
  return <time dateTime={order.createdAt}>{format.shortDate(order.createdAt)}</time>;
}

function Total({ order }: { order: Order }) {
  const t = useTranslation('orders');
  const format = useFormat();
  return isUnquoted(order) ? (
    <Box component="span" sx={{ color: 'text.secondary' }}>
      {t.unquoted}
    </Box>
  ) : (
    <Box component="span" sx={{ fontWeight: 500 }}>
      {format.money(order.totalAmount)}
    </Box>
  );
}

function OrdersTable({ orders }: { orders: Order[] }) {
  const t = useTranslation('orders');
  const common = useTranslation('common');
  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableCell sx={{ width: '9%' }}>{t.thFolio}</TableCell>
          <TableCell sx={{ width: '29%' }}>{t.thEquipment}</TableCell>
          <TableCell sx={{ width: '18%' }}>{t.client}</TableCell>
          <TableCell sx={{ width: '19%' }}>{t.thStatus}</TableCell>
          <TableCell sx={{ width: '11%' }}>{t.thReceived}</TableCell>
          <TableCell sx={{ width: '14%' }} align="right">
            {t.thTotal}
          </TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {orders.map((order) => (
          <TableRow key={order.id} hover sx={{ position: 'relative' }}>
            <TableCell>
              <Folio order={order} />
            </TableCell>
            <TableCell>
              <Equipment order={order} />
            </TableCell>
            <TableCell>{order.client.fullName ?? common.noData}</TableCell>
            <TableCell>
              <OrderStatusCell status={order.status} />
            </TableCell>
            <TableCell sx={{ color: 'text.secondary' }}>
              <Received order={order} />
            </TableCell>
            <TableCell align="right">
              <Total order={order} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function StackedOrders({ orders }: { orders: Order[] }) {
  const t = useTranslation('orders');
  const common = useTranslation('common');
  return (
    <Box
      component="ul"
      sx={{ listStyle: 'none', m: 0, p: 0, borderTop: 1, borderColor: 'text.secondary' }}
    >
      {orders.map((order) => (
        <Box
          component="li"
          key={order.id}
          sx={{
            position: 'relative',
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) auto',
            gap: 1.5,
            py: 2,
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <div>
            <Equipment order={order} />
          </div>
          <Box sx={{ textAlign: 'right' }}>
            <Folio order={order} />
          </Box>
          <Box sx={{ gridColumn: '1 / -1' }}>
            <OrderStatusCell status={order.status} />
          </Box>
          <div>
            <div>{order.client.fullName ?? common.noData}</div>
            <Typography variant="body2" color="textSecondary">
              {t.receivedOn} <Received order={order} />
            </Typography>
          </div>
          <Box sx={{ alignSelf: 'end', textAlign: 'right' }}>
            <Total order={order} />
          </Box>
        </Box>
      ))}
    </Box>
  );
}
