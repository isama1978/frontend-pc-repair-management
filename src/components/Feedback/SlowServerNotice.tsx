import { useEffect, useState } from 'react';
import { Alert, LinearProgress } from '@mui/material';
import { useAppSelector } from '../../app/hooks';
import type { RootState } from '../../app/store';
import { useTranslation } from '../../i18n/useTranslation';

const SLOW_AFTER_MS = 3000;

const selectHasPendingRequest = ({ api }: RootState) =>
  [...Object.values(api.queries), ...Object.values(api.mutations)].some(
    (request) => request?.status === 'pending',
  );

/** La demo se suspende sin uso: si algún pedido demora, avisa que puede estar arrancando. */
export function SlowServerNotice() {
  const isPending = useAppSelector(selectHasPendingRequest);
  return isPending ? <DelayedNotice /> : null;
}

/** Se monta con el pedido y se desmonta con la respuesta: así el reloj empieza de cero. */
function DelayedNotice() {
  const t = useTranslation('common');
  const [isSlow, setIsSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  if (!isSlow) return null;
  return (
    <Alert severity="info" role="status" sx={{ mb: 3, '& .MuiAlert-message': { flexGrow: 1 } }}>
      {t.slowServer}
      <LinearProgress aria-hidden sx={{ mt: 1 }} />
    </Alert>
  );
}
