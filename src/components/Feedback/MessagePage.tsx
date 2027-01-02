import { Link } from 'react-router-dom';
import { Box, Button, Typography } from '@mui/material';
import { useTranslation } from '../../i18n/useTranslation';

interface MessagePageProps {
  title: string;
  description: string;
  /** Por defecto, al inicio. */
  link?: { to: string; label: string };
}

/** Explica por qué no hay nada que mostrar y ofrece una salida. */
export function MessagePage({ title, description, link }: MessagePageProps) {
  const common = useTranslation('common');
  return (
    <Box sx={{ maxWidth: 600, mx: 'auto', py: 3 }}>
      <Typography variant="h1" gutterBottom>
        {title}
      </Typography>
      <Typography variant="lead" sx={{ mb: 4 }}>
        {description}
      </Typography>
      <Button component={Link} to={link?.to ?? '/'} replace variant="contained">
        {link?.label ?? common.goHome}
      </Button>
    </Box>
  );
}
