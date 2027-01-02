import type { SupportedLanguages } from '../features/ui/uiSlice';
import type { IsoDate } from '../services/types';

/** En ambos idiomas el día va antes que el mes: el taller está en Argentina. */
const LOCALES: Record<SupportedLanguages, string> = { es: 'es-AR', en: 'en-GB' };

const DAY = { day: '2-digit', month: '2-digit', year: 'numeric' } as const;

/** `$ 185.000`, o `$ 235,50` si hay centavos. El símbolo es una convención: la API no define la moneda. */
export function formatMoney(amount: number, language: SupportedLanguages): string {
  const cents = Math.round(amount * 100);
  const digits = cents % 100 === 0 ? 0 : 2;
  const number = new Intl.NumberFormat(LOCALES[language], {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(cents / 100);
  // Espacio duro: el símbolo no se separa del número al cortar la línea.
  return `$\u00a0${number}`;
}

/** Para fechas que son un día, como la entrega prevista: la API las envía a las 0 h UTC. */
export function formatDay(date: IsoDate, language: SupportedLanguages): string {
  return new Intl.DateTimeFormat(LOCALES[language], { ...DAY, timeZone: 'UTC' }).format(
    new Date(date),
  );
}

/** Para listados: `30 dic`, con el año solo si no es el actual. En hora local. */
export function formatShortDate(date: IsoDate, language: SupportedLanguages): string {
  const value = new Date(date);
  const parts = new Intl.DateTimeFormat(LOCALES[language], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).formatToParts(value);
  const part = (type: 'day' | 'month' | 'year') => parts.find((p) => p.type === type)?.value;
  const short = `${part('day')} ${part('month')}`;
  return value.getFullYear() === new Date().getFullYear() ? short : `${short} ${part('year')}`;
}

/** Para el historial: `30 dic, 10:20`, con el año solo si no es el actual. */
export function formatShortDateTime(date: IsoDate, language: SupportedLanguages): string {
  const time = new Intl.DateTimeFormat(LOCALES[language], {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(date));
  return `${formatShortDate(date, language)}, ${time}`;
}

/** Para momentos, como el ingreso o la entrega: fecha y hora locales. */
export function formatDateTime(date: IsoDate, language: SupportedLanguages): string {
  return new Intl.DateTimeFormat(LOCALES[language], {
    ...DAY,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(date));
}
