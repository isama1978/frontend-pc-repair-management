import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { buildOrder } from '../../../test/fixtures';
import { api, apiFailure, server } from '../../../test/server';
import { currentStage, fact, open, orderPath, write } from '../testing/orderDetails';
import type { OrderDetail } from '../types';

describe('entregar', () => {
  /** Abre la entrega de una orden lista, con el total que haya en ese momento. */
  async function askToDeliver(changes: Partial<OrderDetail> = {}) {
    await open({ status: 'LISTO' });
    server.use(
      http.get(api(orderPath), () =>
        HttpResponse.json(buildOrder({ status: 'LISTO', ...changes })),
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Entregar equipo' }));
    const dialog = within(screen.getByRole('dialog', { name: '¿Entregar el equipo?' }));
    const confirm = dialog.getByRole('button', { name: 'Entregar equipo' });
    await waitFor(() => expect(confirm).toBeEnabled());
    return { dialog, confirm };
  }

  it.each([
    ['', {}],
    [' Retira el titular ', { notes: 'Retira el titular' }],
  ])('entrega el equipo con la nota "%s" y queda en lectura', async (note, expected) => {
    let body: unknown;
    server.use(
      http.patch(api(`${orderPath}/deliver`), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(
          buildOrder({ status: 'ENTREGADO', deliveredAt: '2027-01-08T14:30:00.000Z' }),
        );
      }),
    );
    const { dialog, confirm } = await askToDeliver();
    expect(dialog.getByText(/Es definitivo/)).toBeInTheDocument();
    write(/Nota/, note);
    fireEvent.click(confirm);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(body).toEqual(expected);
    expect(fact('Entregado el')).toMatch(/08\/01\/2027.*11:30/);
    expect(screen.queryByRole('group', { name: 'Acciones' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });

  it('antes de entregar vuelve a pedir el total: otra persona pudo cambiarlo', async () => {
    const { dialog } = await askToDeliver({ totalAmount: 999 });
    expect(dialog.getByText(/^\$\s999$/)).toBeInTheDocument();
  });

  it('si ya la habían entregado, avisa y muestra los datos actuales', async () => {
    const { confirm } = await askToDeliver();
    server.use(
      http.get(api(orderPath), () => HttpResponse.json(buildOrder({ status: 'ENTREGADO' }))),
      http.patch(api(`${orderPath}/deliver`), () => apiFailure(400, 'INVALID_STATUS_TRANSITION')),
    );
    fireEvent.click(confirm);
    expect(await screen.findByText(/Otra persona cambió la orden/)).toBeInTheDocument();
    await waitFor(() => expect(currentStage()).toBe('Entregado'));
  });
});

describe('cancelar', () => {
  /** Abre la cancelación, cuando ya llegaron los datos actuales de la orden. */
  async function askToCancel(changes: Partial<OrderDetail> = {}) {
    await open(changes);
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar orden' }));
    const dialog = within(screen.getByRole('dialog', { name: '¿Cancelar la orden?' }));
    const confirm = dialog.getByRole('button', { name: 'Cancelar orden' });
    await waitFor(() => expect(confirm).toBeEnabled());
    return { dialog, confirm };
  }

  it('cancela la orden con un motivo de 5 a 500 caracteres', async () => {
    const bodies: unknown[] = [];
    server.use(
      http.patch(api(`${orderPath}/cancel`), async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json(
          buildOrder({ status: 'CANCELADO', cancellationReason: 'Muy caro', parts: [] }),
        );
      }),
    );
    const { dialog, confirm } = await askToCancel();
    expect(dialog.getByText(/Es definitivo.*Los repuestos vuelven al stock/)).toBeInTheDocument();
    expect(dialog.getByText(/Quedan \$\s60 por cobrar/)).toBeInTheDocument();
    for (const invalid of ['  abcd  ', 'x'.repeat(501)]) {
      write(/Motivo/, invalid);
      fireEvent.click(confirm);
      expect(await dialog.findByText(/de 5 a 500 caracteres/)).toBeInTheDocument();
    }
    write(/Motivo/, ' Muy caro ');
    fireEvent.click(confirm);
    expect(await screen.findByText('Motivo: Muy caro')).toBeInTheDocument();
    expect(bodies).toEqual([{ reason: 'Muy caro' }]);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.queryByRole('group', { name: 'Acciones' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });

  it('para no cobrar la mano de obra, lleva a editarla antes de cancelar', async () => {
    const { dialog } = await askToCancel();
    fireEvent.click(dialog.getByRole('button', { name: 'Editar mano de obra' }));
    expect(screen.getByRole('dialog', { name: 'Editar datos' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: /Cancelar/ })).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Mano de obra/)).toHaveFocus();
  });

  it('sin repuestos ni mano de obra, no los menciona al cancelar', async () => {
    const { dialog } = await askToCancel({ laborCost: 0, parts: [] });
    expect(dialog.queryByText(/stock/)).not.toBeInTheDocument();
    expect(dialog.queryByText(/mano de obra/)).not.toBeInTheDocument();
  });

  it('si ya no se puede cancelar, avisa y muestra los datos actuales', async () => {
    const { confirm } = await askToCancel();
    server.use(
      http.get(api(orderPath), () => HttpResponse.json(buildOrder({ status: 'LISTO' }))),
      http.patch(api(`${orderPath}/cancel`), () => apiFailure(400, 'INVALID_STATUS_TRANSITION')),
    );
    write(/Motivo/, 'Muy caro');
    fireEvent.click(confirm);
    expect(await screen.findByText(/Otra persona cambió la orden/)).toBeInTheDocument();
    await waitFor(() => expect(currentStage()).toBe('Listo'));
  });
});
