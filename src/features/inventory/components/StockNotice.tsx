import { Typography } from '@mui/material';
import { useTranslation } from '../../../i18n/useTranslation';
import type { InventoryItem } from '../types';

/** Lo que hay que saber de la cantidad. De un retirado no importa si falta. */
export function StockNotice({ item }: { item: InventoryItem }) {
  const t = useTranslation('inventory');
  const [text, color] = !item.isActive
    ? [t.retired, 'text.secondary']
    : item.stock === 0
      ? [t.outOfStock, 'error.main']
      : item.isLowStock
        ? [t.lowStock, 'warning.main']
        : [];
  if (!text) return null;
  return (
    <Typography variant="body2" sx={{ color, fontWeight: 500 }}>
      {text}
    </Typography>
  );
}
