import { Snackbar } from '@mui/material';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { noticeClosed } from '../../features/ui/uiSlice';

/** Muestra los avisos breves que se piden con `useNotify`. */
export function Notifier() {
  const dispatch = useAppDispatch();
  const notice = useAppSelector((state) => state.ui.notice);
  if (!notice) return null;

  return (
    <Snackbar
      // La clave reinicia el tiempo si llega otro aviso.
      key={notice.id}
      open
      message={notice.message}
      autoHideDuration={5000}
      onClose={(_event, reason) => {
        if (reason !== 'clickaway') dispatch(noticeClosed());
      }}
    />
  );
}
