import { useMemo } from 'react';
import { useAppSelector } from '../app/hooks';
import type { IsoDate } from '../services/types';
import {
  formatDateTime,
  formatDay,
  formatMoney,
  formatShortDate,
  formatShortDateTime,
} from './format';

/** Los formatos de `format.ts`, en el idioma elegido. */
export function useFormat() {
  const language = useAppSelector((state) => state.ui.language);
  return useMemo(
    () => ({
      money: (amount: number) => formatMoney(amount, language),
      day: (date: IsoDate) => formatDay(date, language),
      shortDate: (date: IsoDate) => formatShortDate(date, language),
      shortDateTime: (date: IsoDate) => formatShortDateTime(date, language),
      dateTime: (date: IsoDate) => formatDateTime(date, language),
    }),
    [language],
  );
}
