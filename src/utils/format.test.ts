import { describe, expect, it } from 'vitest';
import { toInstantRange } from './dayRange';
import {
  formatDateTime,
  formatDay,
  formatMoney,
  formatShortDate,
  formatShortDateTime,
} from './format';

it('los tests corren con la hora de Argentina', () => {
  expect(new Date('2027-01-15T00:00:00Z').getTimezoneOffset()).toBe(180);
});

describe('formatMoney', () => {
  it.each([
    [185000, '$ 185.000'],
    [1500, '$ 1.500'],
    [235.5, '$ 235,50'],
    [0, '$ 0'],
    [0.1 + 0.2, '$ 0,30'],
    [99.999, '$ 100'],
  ])('%d es %s', (amount, text) => {
    expect(formatMoney(amount, 'es').replace('\u00a0', ' ')).toBe(text);
  });

  it('en inglés usa sus separadores', () => {
    expect(formatMoney(1235.5, 'en').replace('\u00a0', ' ')).toBe('$ 1,235.50');
  });
});

describe('fechas', () => {
  it('la entrega prevista no retrocede un día', () => {
    expect(formatDay('2027-01-15T00:00:00.000Z', 'es')).toBe('15/01/2027');
    expect(formatDay('2027-01-15T00:00:00.000Z', 'en')).toBe('15/01/2027');
  });

  it('en un listado omite el año actual', () => {
    const year = new Date().getFullYear();
    expect(formatShortDate(`${year}-06-30T15:00:00Z`, 'es')).toBe('30 jun');
    expect(formatShortDate('2020-12-31T02:00:00Z', 'es')).toBe('30 dic 2020');
    expect(formatShortDate('2020-12-31T02:00:00Z', 'en')).toBe('30 Dec 2020');
    expect(formatShortDateTime(`${year}-07-01T02:05:00Z`, 'es')).toBe('30 jun, 23:05');
  });

  it('un momento se muestra en la hora local', () => {
    expect(formatDateTime('2027-01-01T02:05:00.000Z', 'es')).toBe('31/12/2026, 23:05');
  });
});

describe('toInstantRange', () => {
  it('cubre el día local completo', () => {
    expect(toInstantRange({ from: '2027-01-15', to: '2027-01-15' })).toEqual({
      from: '2027-01-15T03:00:00.000Z',
      to: '2027-01-16T02:59:59.999Z',
    });
  });

  it('admite un solo extremo y descarta lo que no es una fecha', () => {
    expect(toInstantRange({ from: '2027-01-15' }).to).toBeUndefined();
    expect(toInstantRange({ from: '2027-02-30', to: 'ayer' })).toEqual({});
  });
});
