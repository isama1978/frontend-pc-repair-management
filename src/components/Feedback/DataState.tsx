import type { ReactNode } from 'react';
import { Alert, Box, Button, Skeleton, Typography } from '@mui/material';
import { useErrorMessage } from '../../config/useErrorMessage';
import { useTranslation } from '../../i18n/useTranslation';

/** Lo que se usa del resultado de un `useGet…Query`. */
export interface QueryState<T> {
  data?: T;
  error?: unknown;
  isFetching: boolean;
  refetch: () => unknown;
}

interface DataStateProps<T> {
  query: QueryState<T>;
  /** Forma del contenido mientras carga. Si falta, renglones. */
  skeleton?: ReactNode;
  isEmpty?: (data: T) => boolean;
  /** Una frase, y la acción que corresponda. */
  empty?: ReactNode;
  children: (data: T) => ReactNode;
}

/** Solo para lectores de pantalla. */
const visuallyHidden = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
} as const;

const defaultSkeleton = Array.from({ length: 5 }, (_, i) => (
  <Skeleton key={i} variant="rectangular" height={56} sx={{ mb: 1 }} />
));

/** Resuelve igual en toda la app la carga, el error y la falta de resultados. */
export function DataState<T>({
  query: { data, error, isFetching, refetch },
  skeleton = defaultSkeleton,
  isEmpty,
  empty,
  children,
}: DataStateProps<T>) {
  const t = useTranslation('common');
  const errorMessage = useErrorMessage();

  if (error) {
    return (
      <Alert
        severity="error"
        action={
          <Button color="inherit" disabled={isFetching} onClick={() => void refetch()}>
            {t.retry}
          </Button>
        }
      >
        {errorMessage(error)}
      </Alert>
    );
  }
  if (data === undefined) {
    return (
      <div role="status">
        <Box component="span" sx={visuallyHidden}>
          {t.loading}
        </Box>
        <Box aria-hidden>{skeleton}</Box>
      </div>
    );
  }
  if (isEmpty?.(data)) {
    return typeof empty === 'string' ? <Typography variant="lead">{empty}</Typography> : empty;
  }
  return children(data);
}
