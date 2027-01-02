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
import type { InventoryItem } from '../types';
import { StockNotice } from './StockNotice';

/** Tabla en escritorio; en pantallas angostas, filas apiladas con los mismos datos. */
export function InventoryList({ items }: { items: InventoryItem[] }) {
  const theme = useTheme();
  const isWide = useMediaQuery(theme.breakpoints.up('md'));
  return isWide ? <InventoryTable items={items} /> : <StackedInventory items={items} />;
}

function InventoryTable({ items }: { items: InventoryItem[] }) {
  const t = useTranslation('inventory');
  const common = useTranslation('common');
  const format = useFormat();
  return (
    <Table sx={{ tableLayout: 'fixed', '& td': { overflowWrap: 'anywhere' } }}>
      <TableHead>
        <TableRow>
          <TableCell sx={{ width: '36%' }}>{t.name}</TableCell>
          <TableCell sx={{ width: '19%' }}>{t.sku}</TableCell>
          <TableCell sx={{ width: '19%' }}>{t.category}</TableCell>
          <TableCell sx={{ width: '12%' }} align="right">
            {t.stock}
          </TableCell>
          <TableCell sx={{ width: '14%' }} align="right">
            {t.price}
          </TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {items.map((item) => (
          <TableRow key={item.id} hover sx={{ position: 'relative' }}>
            <TableCell>
              <RowLink to={`/inventory/${item.id}`}>{item.nameKey}</RowLink>
            </TableCell>
            <TableCell>{item.sku}</TableCell>
            <TableCell sx={{ color: 'text.secondary' }}>
              {item.category || common.noData}
            </TableCell>
            <TableCell align="right">
              {item.stock}
              <StockNotice item={item} />
            </TableCell>
            <TableCell align="right">{format.money(item.unitPrice)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function StackedInventory({ items }: { items: InventoryItem[] }) {
  const t = useTranslation('inventory');
  const format = useFormat();
  return (
    <Box
      component="ul"
      aria-label={t.title}
      sx={{ listStyle: 'none', m: 0, p: 0, borderTop: 1, borderColor: 'text.secondary' }}
    >
      {items.map((item) => (
        <Box
          component="li"
          key={item.id}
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
            <RowLink to={`/inventory/${item.id}`}>{item.nameKey}</RowLink>
            <Typography variant="body2" color="textSecondary">
              {[item.sku, item.category].filter(Boolean).join(' · ')}
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'right' }}>
            <div>{format.money(item.unitPrice)}</div>
            <Typography variant="body2" color="textSecondary">
              {t.inStock(item.stock)}
            </Typography>
            <StockNotice item={item} />
          </Box>
        </Box>
      ))}
    </Box>
  );
}
