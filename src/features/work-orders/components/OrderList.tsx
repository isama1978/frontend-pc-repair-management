import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { RowLink } from '../../../components/Page/RowLink';
import { useTranslation } from '../../../i18n/useTranslation';
import { useFormat } from '../../../utils/useFormat';
import { isUnquoted } from '../domain/orderRules';
import type { Order } from '../types';
import { OrderStatusCell } from './OrderProgress';

interface OrderListProps {
  orders: Order[];
  /** En la ficha de un cliente, todas son suyas. */
  hideClient?: boolean;
}

/** Tabla en escritorio; en pantallas angostas, filas apiladas con los mismos datos. */
export function OrderList(props: OrderListProps) {
  const theme = useTheme();
  const isWide = useMediaQuery(theme.breakpoints.up('md'));
  return isWide ? <OrdersTable {...props} /> : <StackedOrders {...props} />;
}

function Equipment({ order }: { order: Order }) {
  return (
    <>
      <RowLink to={`/orders/${order.id}`}>
        {[order.brand, order.model].filter(Boolean).join(' ')}
      </RowLink>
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

function OrdersTable({ orders, hideClient }: OrderListProps) {
  const t = useTranslation('orders');
  const common = useTranslation('common');
  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableCell sx={{ width: '9%' }}>{t.thFolio}</TableCell>
          <TableCell sx={{ width: '29%' }}>{t.thEquipment}</TableCell>
          {!hideClient && <TableCell sx={{ width: '18%' }}>{t.client}</TableCell>}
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
            {!hideClient && <TableCell>{order.client.fullName ?? common.noData}</TableCell>}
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

function StackedOrders({ orders, hideClient }: OrderListProps) {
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
            {!hideClient && <div>{order.client.fullName ?? common.noData}</div>}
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
