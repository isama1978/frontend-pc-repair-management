import { expect, it } from 'vitest';
import { amountText, parseAmount } from './amount';

it.each([
  ['0', 0],
  ['1500', 1500],
  [' 235,5 ', 235.5],
  ['235.50', 235.5],
  ['1.500', undefined],
  ['10,555', undefined],
  ['-1', undefined],
  ['1e3', undefined],
  ['', undefined],
])('"%s" se lee como %s', (text, amount) => {
  expect(parseAmount(text)).toBe(amount);
});

it('se escribe con la coma o el punto del idioma', () => {
  expect(amountText(235.5, 'es')).toBe('235,5');
  expect(amountText(235.5, 'en')).toBe('235.5');
});
