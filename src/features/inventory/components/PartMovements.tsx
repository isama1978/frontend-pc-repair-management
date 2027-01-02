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
import { PagedSection } from '../../../components/Page/PagedSection';
import { RowLink } from '../../../components/Page/RowLink';
import { useTranslation } from '../../../i18n/useTranslation';
import { freeText } from '../../../utils/freeText';
import { useFormat } from '../../../utils/useFormat';
import { useUrlParams } from '../../../utils/useUrlParams';
import { useGetStockMovementsQuery } from '../api/inventoryApi';
import { signedQuantity } from '../domain/movements';
import type { StockMovement } from '../types';

const PAGE_SIZE = 20;

/** Por qué cambió el stock, de lo más reciente a lo más antiguo. */
export function PartMovements({ partId }: { partId: string }) {
  const t = useTranslation('inventory');
  const isWide = useMediaQuery(useTheme().breakpoints.up('md'));
  const { page } = useUrlParams();
  const movements = useGetStockMovementsQuery({ partId, page, limit: PAGE_SIZE });
  return (
    <PagedSection title={t.movements} query={movements} empty={t.noMovements}>
      {(items) =>
        isWide ? <MovementsTable movements={items} /> : <StackedMovements movements={items} />
      }
    </PagedSection>
  );
}

interface MovementsProps {
  movements: StockMovement[];
}

/** Si fue por una orden, toda la fila lleva a ella. */
function MovementType({ movement: { type, orderId } }: { movement: StockMovement }) {
  const t = useTranslation('inventory');
  return orderId ? (
    <RowLink to={`/orders/${orderId}`} underlined>
      {t.movementTypes[type]}
    </RowLink>
  ) : (
    <Typography component="span" variant="subtitle1">
      {t.movementTypes[type]}
    </Typography>
  );
}

function MovementDate({ movement: { createdAt } }: { movement: StockMovement }) {
  const format = useFormat();
  return <time dateTime={createdAt}>{format.shortDateTime(createdAt)}</time>;
}

function MovementsTable({ movements }: MovementsProps) {
  const t = useTranslation('inventory');
  const common = useTranslation('common');
  return (
    <Table sx={{ tableLayout: 'fixed', '& td': { overflowWrap: 'anywhere' } }}>
      <TableHead>
        <TableRow>
          <TableCell sx={{ width: '14%' }}>{t.date}</TableCell>
          <TableCell sx={{ width: '21%' }}>{t.movement}</TableCell>
          <TableCell sx={{ width: '10%' }} align="right">
            {t.quantity}
          </TableCell>
          <TableCell sx={{ width: '10%' }} align="right">
            {t.stock}
          </TableCell>
          <TableCell sx={{ width: '19%', pl: 4 }}>{t.person}</TableCell>
          <TableCell sx={{ width: '26%' }}>{t.reason}</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {movements.map((movement) => (
          <TableRow
            key={movement.id}
            hover={!!movement.orderId}
            sx={{ position: 'relative' }}
          >
            <TableCell sx={{ color: 'text.secondary' }}>
              <MovementDate movement={movement} />
            </TableCell>
            <TableCell>
              <MovementType movement={movement} />
            </TableCell>
            <TableCell align="right" sx={{ fontWeight: 500 }}>
              {signedQuantity(movement)}
            </TableCell>
            <TableCell align="right">{movement.stockAfter}</TableCell>
            <TableCell sx={{ pl: 4 }}>{movement.user?.fullName ?? common.noData}</TableCell>
            <TableCell sx={{ whiteSpace: 'pre-line' }}>{movement.reason || '—'}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function StackedMovements({ movements }: MovementsProps) {
  const t = useTranslation('inventory');
  const common = useTranslation('common');
  return (
    <Box
      component="ul"
      aria-label={t.movements}
      sx={{ listStyle: 'none', m: 0, p: 0, borderTop: 1, borderColor: 'text.secondary' }}
    >
      {movements.map((movement) => (
        <Box
          component="li"
          key={movement.id}
          sx={{
            position: 'relative',
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) auto',
            gap: 2,
            py: 2,
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Box sx={{ overflowWrap: 'anywhere' }}>
            <MovementType movement={movement} />
            {movement.reason && <Typography sx={freeText}>{movement.reason}</Typography>}
            <Typography variant="body2" color="textSecondary">
              <MovementDate movement={movement} /> · {movement.user?.fullName ?? common.noData}
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'right' }}>
            <Typography sx={{ fontWeight: 500 }}>{signedQuantity(movement)}</Typography>
            <Typography variant="body2" color="textSecondary">
              {t.stockAfter(movement.stockAfter)}
            </Typography>
          </Box>
        </Box>
      ))}
    </Box>
  );
}
