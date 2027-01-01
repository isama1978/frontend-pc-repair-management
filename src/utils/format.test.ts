import { describe, expect, it } from 'vitest';
import { toInstantRange } from './dayRange';
import { formatDateTime, formatDay, formatMoney } from './format';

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
