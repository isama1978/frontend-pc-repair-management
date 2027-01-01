import { Typography } from '@mui/material';
import { PageHeader } from '../../../components/Page/PageHeader';
import { useTranslation } from '../../../i18n/useTranslation';

/** Provisorio: el listado llega con HU-23. */
export function UsersPage() {
  const t = useTranslation('users');
  return (
    <>
      <PageHeader title={t.title} />
      <Typography variant="lead">{t.comingSoon}</Typography>
    </>
  );
}
