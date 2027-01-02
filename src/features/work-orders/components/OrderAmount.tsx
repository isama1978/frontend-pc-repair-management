import {
  Box,
  IconButton,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import DeleteOutlined from '@mui/icons-material/DeleteOutlined';
import { useTranslation } from '../../../i18n/useTranslation';
import { useFormat } from '../../../utils/useFormat';
import { visuallyHidden } from '../../../utils/visuallyHidden';
import { isUnquoted } from '../domain/orderRules';
import type { OrderDetail, OrderPart } from '../types';

interface OrderAmountProps {
  order: OrderDetail;
  /** Sin esto, los repuestos solo se ven. */
  onRemovePart?: (part: OrderPart) => void;
}

/** Repuestos, mano de obra y total. */
export function OrderAmount({ order, onRemovePart }: OrderAmountProps) {
  const t = useTranslation('orders');
  const common = useTranslation('common');
  const format = useFormat();
  const showRemove = onRemovePart !== undefined && order.parts.length > 0;

  return (
    <Paper component="section" sx={{ p: { xs: 2.5, sm: 3.5 } }}>
      <Typography variant="h3" component="h2" sx={{ mb: 1 }}>
        {t.summaryTitle}
      </Typography>

      <Table
        sx={{
          '& th, & td': { px: 0 },
          '& td:first-of-type': { pr: 1.5 },
          '& tbody tr:last-child td': { borderBottom: 0 },
        }}
      >
        <TableHead>
          <TableRow>
            <TableCell>{t.thConcept}</TableCell>
            <TableCell sx={{ width: 56 }}>{t.thQuantity}</TableCell>
            {showRemove && (
              <TableCell sx={{ width: 52 }}>
                <Box component="span" sx={visuallyHidden}>
                  {t.thActions}
                </Box>
              </TableCell>
            )}
            <TableCell align="right">{t.summaryTitle}</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {order.parts.map((part) => (
            <TableRow key={part.id}>
              <TableCell sx={{ overflowWrap: 'anywhere' }}>
                {part.partName ?? common.noData}
                {part.quantity > 1 && (
                  <Typography variant="body2" color="textSecondary">
                    {t.unitPrice(format.money(part.unitPrice))}
                  </Typography>
                )}
              </TableCell>
              <TableCell>× {part.quantity}</TableCell>
              {showRemove && (
                <TableCell align="right">
                  <IconButton
                    color="error"
                    aria-label={`${t.removePart}: ${part.partName ?? common.noData}`}
                    onClick={() => onRemovePart(part)}
                  >
                    <DeleteOutlined fontSize="small" />
                  </IconButton>
                </TableCell>
              )}
              <TableCell align="right">{format.money(part.subtotal)}</TableCell>
            </TableRow>
          ))}
          <TableRow>
            <TableCell colSpan={showRemove ? 3 : 2}>{t.laborCost}</TableCell>
            <TableCell align="right">{format.money(order.laborCost)}</TableCell>
          </TableRow>
        </TableBody>
      </Table>

      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          gap: 1,
          borderTop: 1,
          borderColor: 'text.primary',
          pt: 1.75,
        }}
      >
        <span>{t.thTotal}</span>
        {isUnquoted(order) ? (
          <Typography variant="lead" component="span" color="textSecondary">
            {t.unquoted}
          </Typography>
        ) : (
          <Typography variant="amount">{format.money(order.totalAmount)}</Typography>
        )}
      </Box>
    </Paper>
  );
}
