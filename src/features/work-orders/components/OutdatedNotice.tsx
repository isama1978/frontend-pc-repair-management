import { useEffect, useRef } from 'react';
import { Alert } from '@mui/material';
import { useTranslation } from '../../../i18n/useTranslation';

/**
 * Otra persona cambió la orden mientras se la modificaba. La acción pudo empezar
 * más abajo y su botón puede ya no estar: el aviso se pone a la vista y toma el foco.
 */
export function OutdatedNotice() {
  const t = useTranslation('orders');
  const ref = useRef<HTMLDivElement>(null);

  // En un efecto: el diálogo, al cerrarse, primero devuelve el foco a su botón.
  useEffect(() => {
    ref.current?.focus({ preventScroll: true });
    ref.current?.scrollIntoView?.({ block: 'center' });
  }, []);

  return (
    <Alert ref={ref} tabIndex={-1} severity="warning" sx={{ mt: 3, maxWidth: 600 }}>
      {t.orderOutdated}
    </Alert>
  );
}
