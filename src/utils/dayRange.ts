import type { IsoDate } from '../services/types';

interface DayRange {
  /** Días como los da `<input type="date">`: `2027-01-15`. */
  from?: string;
  to?: string;
}

/** Medianoche local del día, o undefined si no es una fecha real (por ejemplo, un 30 de febrero). */
function parseLocalDay(value: string | undefined): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? '');
  if (!match) return undefined;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);
  const isReal =
    date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  return isReal ? date : undefined;
}

/** Una fecha real y completa. Antes del 2000 es un año a medio escribir. */
export const isDay = (value: string) => value >= '2000' && parseLocalDay(value) !== undefined;

/**
 * Convierte días locales en los instantes exactos que filtra la API. Sin hora,
 * la API tomaría el día en UTC y en Argentina quedaría corrido tres horas.
 */
export function toInstantRange({ from, to }: DayRange): { from?: IsoDate; to?: IsoDate } {
  const start = parseLocalDay(from);
  const end = parseLocalDay(to);
  end?.setHours(23, 59, 59, 999);
  return { from: start?.toISOString(), to: end?.toISOString() };
}
