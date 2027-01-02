import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';

/** Edición de una ficha. Queda en la dirección (`?edit=1`): "atrás" la cierra. */
export function useEditMode(canEdit = true) {
  const [params, setParams] = useSearchParams();
  const isEditing = canEdit && params.has('edit');

  // Al cerrarla desaparece el botón que tenía el foco: sigue en el título de la ficha.
  const titleRef = useRef<HTMLHeadingElement>(null);
  const wasEditing = useRef(isEditing);
  useEffect(() => {
    if (wasEditing.current && !isEditing) titleRef.current?.focus();
    wasEditing.current = isEditing;
  }, [isEditing]);

  return {
    isEditing,
    titleRef,
    openEdit: () => setParams({ edit: '1' }),
    closeEdit: () => setParams({}, { replace: true }),
  };
}
