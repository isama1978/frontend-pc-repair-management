import { useId, type FormEvent, type ReactNode } from 'react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import { useErrorMessage } from '../../config/useErrorMessage';
import { useTranslation } from '../../i18n/useTranslation';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  /** Qué va a pasar, y los campos si hacen falta: Enter confirma. */
  children: ReactNode;
  /** La acción, no "Aceptar": "Quitar repuesto". */
  confirmLabel: string;
  destructive?: boolean;
  /** Si hay un campo con `autoFocus`. Si no, empieza en "Volver", la opción segura. */
  focusContent?: boolean;
  /** Para formularios largos: más ancho, y a pantalla completa en celulares. */
  wide?: boolean;
  /** Si todavía no hay nada que confirmar. */
  confirmDisabled?: boolean;
  isLoading?: boolean;
  error?: unknown;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  destructive = false,
  focusContent = false,
  wide = false,
  confirmDisabled = false,
  isLoading = false,
  error,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const t = useTranslation('common');
  const errorMessage = useErrorMessage();
  const titleId = useId();
  const isPhone = useMediaQuery(useTheme().breakpoints.down('sm'));

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    onConfirm();
  };

  return (
    // Con un pedido en curso no se cierra: no se sabría si se hizo.
    <Dialog
      open={open}
      onClose={isLoading ? undefined : onClose}
      aria-labelledby={titleId}
      fullWidth
      maxWidth={wide ? 'sm' : 'xs'}
      fullScreen={wide && isPhone}
    >
      <Box
        component="form"
        noValidate
        onSubmit={onSubmit}
        // Si no entra en la pantalla, se desplaza el contenido y no los botones.
        sx={{ display: 'flex', flexDirection: 'column', minHeight: 0, flexGrow: 1 }}
      >
        <DialogTitle id={titleId}>{title}</DialogTitle>
        <DialogContent>
          {children}
          {error !== undefined && (
            <Alert severity="error" sx={{ mt: 2 }}>
              {errorMessage(error)}
            </Alert>
          )}
        </DialogContent>
        <DialogActions sx={{ flexWrap: 'wrap' }}>
          {/* "Volver" y no "Cancelar", que se confunde con cancelar una orden. */}
          <Button autoFocus={!focusContent} disabled={isLoading} onClick={onClose}>
            {t.goBack}
          </Button>
          <Button
            type="submit"
            variant="contained"
            color={destructive ? 'error' : 'primary'}
            disabled={isLoading || confirmDisabled}
          >
            {confirmLabel}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
