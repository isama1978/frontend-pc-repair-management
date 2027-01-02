import { fireEvent, screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { buildOrder, tech } from '../../../test/fixtures';
import { renderApp } from '../../../test/renderWithProviders';
import { api, server } from '../../../test/server';
import type { OrderDetail, OrderHistoryEntry } from '../types';

export const order = buildOrder();
export const orderPath = `/orders/${order.id}`;
export const entry: Partial<OrderHistoryEntry> = {
  id: 'h1',
  newStatus: 'REPARANDO',
  createdAt: order.createdAt,
  notes: 'Aprobado',
};
export const historyOf = (...entries: Partial<OrderHistoryEntry>[]) =>
  http.get(api(`${orderPath}/history`), () => HttpResponse.json(entries));

export const currentStage = () =>
  document.querySelector('[aria-current="step"]')?.textContent;

/** Abre el detalle con un enlace directo. */
export async function open(changes: Partial<OrderDetail> = {}, user = tech) {
  server.use(http.get(api(orderPath), () => HttpResponse.json(buildOrder(changes))), historyOf(entry));
  renderApp(orderPath, user);
  await screen.findByRole('heading', { level: 1, name: 'Dell Latitude 5420' });
}

/** Los botones de la orden, sin contar los que se repiten en casi todos los estados. */
export const actions = () => {
  const group = screen.queryByRole('group', { name: 'Acciones' });
  return group
    ? within(group)
        .getAllByRole('button')
        .map((button) => button.textContent)
        .filter((name) => name !== 'Editar datos' && name !== 'Cancelar orden')
    : [];
};

/** Abre el diálogo de una acción y devuelve cómo confirmarla. */
export function openAction(name: string) {
  fireEvent.click(screen.getByRole('button', { name }));
  const dialog = within(screen.getByRole('dialog', { name }));
  return () => fireEvent.click(dialog.getByRole('button', { name }));
}

export const write = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

/** El valor que acompaña a una etiqueta de la ficha. */
export const fact = (label: string) => screen.getByText(label, { selector: 'dt' }).nextSibling?.textContent;
