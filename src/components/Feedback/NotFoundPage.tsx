import { Container } from '@mui/material';
import { useTranslation } from '../../i18n/useTranslation';
import { MessagePage } from './MessagePage';

/** Dirección inexistente. Se ve con o sin sesión; "/" lleva a donde corresponda. */
export function NotFoundPage() {
  const t = useTranslation('notFound');
  return (
    <Container component="main" sx={{ py: 5 }}>
      <MessagePage title={t.title} description={t.description} />
    </Container>
  );
}
