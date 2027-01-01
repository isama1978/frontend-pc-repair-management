import React from 'react';
import { Link } from 'react-router-dom';
import { Button, Container, Typography } from '@mui/material';
import { useAppSelector } from '../../app/hooks';
import { uiDictionaries } from '../../config/i18nDictionaries';

/** Dirección inexistente. Se ve con o sin sesión; "/" lleva a donde corresponda. */
export const NotFoundPage: React.FC = () => {
  const language = useAppSelector((state) => state.ui.language);
  const t = uiDictionaries[language].notFound;

  return (
    <Container component="main" maxWidth="sm" sx={{ py: 8 }}>
      <Typography variant="h4" component="h1" gutterBottom>
        {t.title}
      </Typography>
      <Typography sx={{ mb: 3 }}>{t.description}</Typography>
      <Button component={Link} to="/" replace variant="contained" sx={{ minHeight: 44 }}>
        {t.goHome}
      </Button>
    </Container>
  );
};
