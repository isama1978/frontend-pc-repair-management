import { useNavigate } from 'react-router-dom';
import { Box } from '@mui/material';
import { useNotify } from '../../../components/Feedback/useNotify';
import { PageHeader } from '../../../components/Page/PageHeader';
import { useTranslation } from '../../../i18n/useTranslation';
import { useCreateInventoryItemMutation } from '../api/inventoryApi';
import { PartForm } from '../components/PartForm';
import { EMPTY_PART, toCreatePart, type PartFields } from '../domain/partFields';

export function NewPartPage() {
  const t = useTranslation('inventory');
  const navigate = useNavigate();
  const notify = useNotify();
  const [createPart, { isLoading }] = useCreateInventoryItemMutation();

  const onSave = async (fields: PartFields) => {
    const result = await createPart(toCreatePart(fields));
    if (result.error) return result.error;
    notify(t.created);
    // Reemplaza al formulario: con "atrás" se daría de alta otra vez.
    void navigate(`/inventory/${result.data.id}`, { replace: true });
    return undefined;
  };

  return (
    <Box sx={{ maxWidth: 640 }}>
      <PageHeader title={t.newPart} />
      <PartForm
        isNew
        initial={EMPTY_PART}
        submitLabel={t.create}
        isSaving={isLoading}
        onSave={onSave}
        onCancel={() => void navigate('/inventory', { replace: true })}
      />
    </Box>
  );
}
