import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { buildOrder } from '../../../test/fixtures';
import { api, apiFailure, server } from '../../../test/server';
import { open, order, orderPath } from '../testing/orderDetails';

describe('quitar un repuesto', () => {
  /** Abre la confirmación para quitar el único repuesto. */
  function askToRemove() {
    fireEvent.click(screen.getByRole('button', { name: 'Quitar repuesto: Batería Dell' }));
    const dialog = within(screen.getByRole('dialog', { name: '¿Quitar el repuesto?' }));
    const click = (name: string) => fireEvent.click(dialog.getByRole('button', { name }));
    return { dialog, click };
  }

  it('quita un repuesto con el id del renglón, no con el del inventario', async () => {
    let removed: unknown;
    server.use(
      http.delete(api(`${orderPath}/parts/:orderPartId`), ({ params }) => {
        removed = params.orderPartId;
        return HttpResponse.json(buildOrder({ parts: [], totalAmount: 60 }));
      }),
    );
    await open({ parts: [{ ...order.parts[0], quantity: 2 }] });
    const { dialog, click } = askToRemove();
    expect(dialog.getByText('Batería Dell × 2')).toBeInTheDocument();
    expect(dialog.getByText('Vuelven 2 unidades al stock.')).toBeInTheDocument();
    click('Quitar repuesto');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(removed).toBe(order.parts[0].id);
    expect(screen.queryByText('Batería Dell')).not.toBeInTheDocument();
    expect(screen.getByText(/^\$\s60$/, { selector: 'span' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Agregar repuesto' })).toHaveFocus();
  });

  it('no quita el repuesto si no se confirma', async () => {
    await open();
    const { click } = askToRemove();
    click('Volver');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByText('Batería Dell')).toBeInTheDocument();
  });

  it('si otra persona ya lo había quitado, avisa y recarga la orden', async () => {
    await open();
    const { click } = askToRemove();
    server.use(
      http.get(api(orderPath), () => HttpResponse.json(buildOrder({ parts: [] }))),
      http.delete(api(`${orderPath}/parts/:id`), () => apiFailure(404, 'ORDER_PART_NOT_FOUND')),
    );
    click('Quitar repuesto');
    expect(await screen.findByText(/Otra persona cambió la orden/)).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText('Batería Dell')).not.toBeInTheDocument());
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('si falla por otra causa, lo dice en el diálogo', async () => {
    await open();
    const { dialog, click } = askToRemove();
    server.use(
      http.delete(api(`${orderPath}/parts/:id`), () => apiFailure(500, 'INTERNAL_SERVER_ERROR')),
    );
    click('Quitar repuesto');
    expect(await dialog.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Batería Dell')).toBeInTheDocument();
  });
});
