import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { useAppSelector } from '../../../app/hooks';
import { uiDictionaries } from '../../../config/i18nDictionaries';
import { ORDER_STAGE_COUNT, ORDER_STATUS_STYLE } from '../../../theme/orderStatus';
import type { OrderStatus } from '../types';

const STAGE_INDEXES = Array.from({ length: ORDER_STAGE_COUNT }, (_, i) => i);

function Segment({ reached, color }: { reached: boolean; color: string }) {
  return (
    <Box
      aria-hidden
      sx={{ flex: 1, height: reached ? 3 : '1px', bgcolor: reached ? color : 'brand.track' }}
    />
  );
}

/** Versión compacta: nombre del estado y siete tramos. Para listados. */
export function OrderStatusCell({ status }: { status: OrderStatus }) {
  const language = useAppSelector((state) => state.ui.language);
  const { reached, color } = ORDER_STATUS_STYLE[status];
  return (
    <Box sx={{ display: 'grid', gap: '9px' }}>
      <Typography sx={{ color, fontWeight: 500 }}>
        {uiDictionaries[language].orders.status[status]}
      </Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '3px', width: 132, height: 3 }}>
        {STAGE_INDEXES.map((i) => (
          <Segment key={i} reached={i < reached} color={color} />
        ))}
      </Box>
    </Box>
  );
}

/** Versión completa: cada tramo con su nombre. Para el detalle. */
export function OrderProgress({ status }: { status: OrderStatus }) {
  const language = useAppSelector((state) => state.ui.language);
  const { stages } = uiDictionaries[language].orders;
  const { reached, color } = ORDER_STATUS_STYLE[status];
  return (
    <Box
      component="ol"
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(auto-fit, minmax(90px, 1fr))', md: 'repeat(7, 1fr)' },
        gap: '12px 6px',
        listStyle: 'none',
        m: 0,
        p: 0,
      }}
    >
      {STAGE_INDEXES.map((i) => {
        const current = i === reached - 1;
        return (
          <Box component="li" key={i} aria-current={current ? 'step' : undefined}>
            <Box sx={{ display: 'flex', alignItems: 'center', height: 3, mb: 1.25 }}>
              <Segment reached={i < reached} color={color} />
            </Box>
            <Typography
              variant="body2"
              sx={{
                color: current ? color : i < reached ? 'text.primary' : 'text.secondary',
                fontWeight: current ? 600 : 400,
              }}
            >
              {stages[i]}
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
}
