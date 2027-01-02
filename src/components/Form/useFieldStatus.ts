import type { FieldError } from 'react-hook-form';
import { useTranslation } from '../../i18n/useTranslation';

interface FieldTexts {
  /** Si lo escrito no es válido. */
  invalid?: string;
  /** Si no hay error. */
  help?: string;
  /** Largo máximo de la API. */
  max?: number;
}

/** Devuelve una función que da a un campo su error, con el texto que corresponde. */
export function useFieldStatus() {
  const common = useTranslation('common');
  return (error: FieldError | undefined, { invalid, help, max }: FieldTexts = {}) => {
    if (!error) return { error: false, helperText: help };
    if (error.type === 'server') return { error: true, helperText: error.message };
    const isTooLong = error.type === 'too_big' && max !== undefined;
    return { error: true, helperText: isTooLong ? common.tooLong(max) : invalid };
  };
}
