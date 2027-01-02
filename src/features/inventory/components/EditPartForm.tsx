import { useState } from 'react';
import { useAppSelector } from '../../../app/hooks';
import { useNotify } from '../../../components/Feedback/useNotify';
import { useTranslation } from '../../../i18n/useTranslation';
import { useUpdateInventoryItemMutation } from '../api/inventoryApi';
import { partChanges, toPartFields, type PartFields } from '../domain/partFields';
import type { InventoryItem } from '../types';
import { PartForm } from './PartForm';

interface EditPartFormProps {
  part: InventoryItem;
  /** Guardado, o sin nada que guardar. */
  onDone: () => void;
  onCancel: () => void;
}

export function EditPartForm({ part, onDone, onCancel }: EditPartFormProps) {
  const t = useTranslation('inventory');
  const notify = useNotify();
  const language = useAppSelector((state) => state.ui.language);
  // Se compara con lo que había al abrir, aunque el repuesto se recargue por detrás.
  const [opened] = useState(part);
  const [updatePart, { isLoading }] = useUpdateInventoryItemMutation();

  const onSave = async (fields: PartFields) => {
    const data = partChanges(opened, fields);
    if (Object.keys(data).length > 0) {
      const result = await updatePart({ id: opened.id, data });
      if (result.error) return result.error;
      notify(t.changesSaved);
    }
    onDone();
    return undefined;
  };

  return (
    <PartForm
      initial={toPartFields(opened, language)}
      submitLabel={t.saveChanges}
      isSaving={isLoading}
      onSave={onSave}
      onCancel={onCancel}
    />
  );
}
