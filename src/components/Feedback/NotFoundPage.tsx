import React from 'react';
import { Link } from 'react-router-dom';
import { Button, Container, Typography } from '@mui/material';
import { useTranslation } from '../../i18n/useTranslation';

/** Dirección inexistente. Se ve con o sin sesión; "/" lleva a donde corresponda. */
export const NotFoundPage: React.FC = () => {
  const t = useTranslation('notFound');

  return (
    <Container component="main" maxWidth="sm" sx={{ py: 8 }}>
      <Typography variant="h1" gutterBottom>
        {t.title}
      </Typography>
      <Typography variant="lead" sx={{ mb: 4 }}>{t.description}</Typography>
      <Button component={Link} to="/" replace variant="contained">
        {t.goHome}
      </Button>
    </Container>
  );
};
