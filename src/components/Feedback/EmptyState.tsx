import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button, Typography } from '@mui/material';

export interface EmptyStateProps {
  text: string;
  detail?: ReactNode;
  label?: string;
  action?: () => void;
  /** En lugar de la acción, una pantalla. */
  to?: string;
  /** Datos para esa pantalla. */
  state?: unknown;
}

/** Un listado sin resultados: el motivo y, si la hay, la salida. */
export function EmptyState({ text, detail, label, action, to, state }: EmptyStateProps) {
  return (
    <div role="status">
      <Typography variant="lead" sx={{ mb: detail ? 1 : 2 }}>
        {text}
      </Typography>
      {detail && (
        <Typography color="textSecondary" sx={{ mb: 2 }}>
          {detail}
        </Typography>
      )}
      {to && (
        <Button component={Link} to={to} state={state} variant="outlined">
          {label}
        </Button>
      )}
      {action && (
        <Button variant="outlined" onClick={action}>
          {label}
        </Button>
      )}
    </div>
  );
}
