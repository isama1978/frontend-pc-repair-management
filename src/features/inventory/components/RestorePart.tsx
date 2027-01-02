import { Alert, Button } from '@mui/material';
import { useNotify } from '../../../components/Feedback/useNotify';
import { useErrorMessage } from '../../../config/useErrorMessage';
import { useTranslation } from '../../../i18n/useTranslation';
import { useSetPartActiveMutation } from '../api/inventoryApi';

interface RestorePartProps {
  partId: string;
  /** Este botón ya no va a estar: el foco tiene que seguir en otro lado. */
  onRestored: () => void;
}

/** Reincorpora al catálogo. Sin confirmación: se deshace retirándolo. */
export function RestorePart({ partId, onRestored }: RestorePartProps) {
  const t = useTranslation('inventory');
  const notify = useNotify();
  const errorMessage = useErrorMessage();
  const [setActive, { isLoading, error }] = useSetPartActiveMutation();

  const onRestore = async () => {
    const result = await setActive({ id: partId, isActive: true });
    if (result.error) return;
    notify(t.restoredDone);
    onRestored();
  };

  return (
    <>
      {error && (
        <Alert severity="error" sx={{ width: '100%', maxWidth: 600 }}>
          {errorMessage(error)}
        </Alert>
      )}
      <Button variant="contained" disabled={isLoading} onClick={() => void onRestore()}>
        {t.restore}
      </Button>
    </>
  );
}
