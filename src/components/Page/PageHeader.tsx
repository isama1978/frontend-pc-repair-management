import type { ReactNode } from 'react';
import { Box, Typography } from '@mui/material';

interface PageHeaderProps {
  title: string;
  actions?: ReactNode;
}

/** Título de un listado, con sus acciones a la derecha o debajo. */
export function PageHeader({ title, actions }: PageHeaderProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        gap: 2,
        mb: 4,
      }}
    >
      <Typography variant="h1">{title}</Typography>
      {actions}
    </Box>
  );
}
