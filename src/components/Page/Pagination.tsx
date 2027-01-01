import { Box, IconButton, Typography } from '@mui/material';
import ChevronLeftOutlined from '@mui/icons-material/ChevronLeftOutlined';
import ChevronRightOutlined from '@mui/icons-material/ChevronRightOutlined';
import { useTranslation } from '../../i18n/useTranslation';

interface PaginationProps {
  /** Desde 1, como en la API. */
  page: number;
  limit: number;
  total: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, limit, total, onChange }: PaginationProps) {
  const t = useTranslation('common');
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <Box
      component="nav"
      aria-label={t.pagination}
      sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 1, mt: 2 }}
    >
      <Typography variant="body2" role="status">
        {t.range(from, to, total)}
      </Typography>
      <IconButton
        color="inherit"
        aria-label={t.previousPage}
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        <ChevronLeftOutlined fontSize="small" />
      </IconButton>
      <IconButton
        color="inherit"
        aria-label={t.nextPage}
        disabled={to >= total}
        onClick={() => onChange(page + 1)}
      >
        <ChevronRightOutlined fontSize="small" />
      </IconButton>
    </Box>
  );
}
