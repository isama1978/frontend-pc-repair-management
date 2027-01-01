import { useAppSelector } from '../app/hooks';
import { dictionaries, type Section } from './dictionaries';

/** Textos de una sección en el idioma elegido: `const t = useTranslation('orders')`. */
export function useTranslation<S extends Section>(section: S): (typeof dictionaries)[S]['es'] {
  const language = useAppSelector((state) => state.ui.language);
  return dictionaries[section][language];
}
