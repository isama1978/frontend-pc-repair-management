import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Link } from '@mui/material';

interface RowLinkProps {
  to: string;
  /** Si solo algunas filas llevan a otra pantalla, para distinguirlas. */
  underlined?: boolean;
  children: ReactNode;
}

/**
 * Nombre de una fila, con el enlace a su detalle. El enlace cubre toda la fila, que
 * tiene que ser `position: relative`: así sirve también para abrir otra pestaña.
 */
export function RowLink({ to, underlined = false, children }: RowLinkProps) {
  return (
    <Link
      component={RouterLink}
      to={to}
      variant="subtitle1"
      underline={underlined ? 'always' : 'none'}
      sx={{
        color: 'text.primary',
        overflowWrap: 'anywhere',
        '&::after': { content: '""', position: 'absolute', inset: 0 },
        '&:focus-visible': { outline: 'none' },
        '&:focus-visible::after': {
          // Con aire a los lados, para no pisar lo que llega al borde.
          inset: '0 -8px',
          outline: '2px solid',
          outlineColor: 'brand.accent',
          outlineOffset: -2,
        },
      }}
    >
      {children}
    </Link>
  );
}
