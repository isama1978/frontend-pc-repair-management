import type { SupportedLanguages } from '../features/ui/uiSlice';

/**
 * Lee un importe escrito a mano: 0 o más, con coma o punto y hasta 2 decimales.
 * `1.500` no se acepta: podría ser mil quinientos o uno y medio.
 */
export function parseAmount(text: string): number | undefined {
  const value = text.trim();
  return /^\d+([.,]\d{1,2})?$/.test(value) ? Number(value.replace(',', '.')) : undefined;
}

/** Lee una cantidad escrita a mano: un entero, 0 o más, que entre en la base. */
export function parseCount(text: string): number | undefined {
  const value = text.trim();
  return /^\d{1,9}$/.test(value) ? Number(value) : undefined;
}

/** El importe como se escribe en un campo, sin símbolo ni separador de miles. */
export const amountText = (amount: number, language: SupportedLanguages) =>
  language === 'es' ? String(amount).replace('.', ',') : String(amount);
