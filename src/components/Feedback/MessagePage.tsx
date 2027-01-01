import { Link } from 'react-router-dom';
import { Box, Button, Typography } from '@mui/material';
import { useTranslation } from '../../i18n/useTranslation';

interface MessagePageProps {
  title: string;
  description: string;
}

/** Explica por qué no hay nada que mostrar y ofrece volver al inicio. */
export function MessagePage({ title, description }: MessagePageProps) {
  const common = useTranslation('common');
  return (
    <Box sx={{ maxWidth: 600, mx: 'auto', py: 3 }}>
      <Typography variant="h1" gutterBottom>
        {title}
      </Typography>
      <Typography variant="lead" sx={{ mb: 4 }}>
        {description}
      </Typography>
      <Button component={Link} to="/" replace variant="contained">
        {common.goHome}
      </Button>
    </Box>
  );
}
