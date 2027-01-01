import { describe, expect, it } from 'vitest';
import { admin, buildOrder, tech } from '../../../test/fixtures';
import {
  canCancel,
  canChangeParts,
  canDeliver,
  canEdit,
  canModifyOrder,
  ORDER_STATUSES,
} from './orderRules';

describe('reglas de una orden', () => {
  // Tabla de la sección 4 de docs/guia-frontend.md
  it.each([
    // estado, repuestos, cancelar, entregar, editar
    ['RECIBIDO', false, true, false, true],
    ['DIAGNOSTICANDO', true, true, false, true],
    ['PRESUPUESTADO', true, true, false, true],
    ['ESPERANDO_REPUESTO', true, true, false, true],
    ['REPARANDO', true, true, false, true],
    ['TESTEANDO', true, true, false, true],
    ['LISTO', false, false, true, true],
    ['ENTREGADO', false, false, false, false],
    ['CANCELADO', false, false, false, false],
  ] as const)('%s', (status, parts, cancel, deliver, edit) => {
    expect(canChangeParts(status)).toBe(parts);
    expect(canCancel(status)).toBe(cancel);
    expect(canDeliver(status)).toBe(deliver);
    expect(canEdit(status)).toBe(edit);
  });

  it('contempla los nueve estados', () => {
    expect(ORDER_STATUSES).toHaveLength(9);
  });

  it('un técnico modifica solo sus órdenes y un administrador, todas', () => {
    const own = buildOrder();
    const foreign = buildOrder({ technician: { id: 'otro', fullName: 'Diego' } });
    expect(canModifyOrder(tech, own)).toBe(true);
    expect(canModifyOrder(tech, foreign)).toBe(false);
    expect(canModifyOrder(tech, buildOrder({ technician: null }))).toBe(false);
    expect(canModifyOrder(admin, foreign)).toBe(true);
    expect(canModifyOrder(null, own)).toBe(false);
  });
});
