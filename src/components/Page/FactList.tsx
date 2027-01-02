import type { ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { useTranslation } from '../../i18n/useTranslation';
import { freeText } from '../../utils/freeText';

interface FactListProps {
  facts: [label: string, value: ReactNode][];
  /** Para `grid-template-columns`. Si falta, dos columnas. */
  columns?: string | Record<string, string>;
}

/** Ficha de datos. Un dato vacío lo dice. */
export function FactList({ facts, columns = 'repeat(2, minmax(0, 1fr))' }: FactListProps) {
  const t = useTranslation('common');
  return (
    <Box
      component="dl"
      sx={{ display: 'grid', gridTemplateColumns: columns, gap: '16px 24px', m: 0 }}
    >
      {facts.map(([label, value]) => (
        <div key={label}>
          <Typography component="dt" variant="body2" color="textSecondary">
            {label}
          </Typography>
          <Typography component="dd" sx={{ m: 0, mt: 0.25, ...freeText }}>
            {value || t.noData}
          </Typography>
        </div>
      ))}
    </Box>
  );
}
