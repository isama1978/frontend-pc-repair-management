import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { buildOrder } from '../../../test/fixtures';
import { api, apiFailure, server } from '../../../test/server';
import { currentStage, open, orderPath, write } from '../testing/orderDetails';
import type { OrderDetail } from '../types';

describe('editar datos', () => {
  const save = () => screen.getByRole('button', { name: 'Guardar cambios' });

  async function openEdit(changes: Partial<OrderDetail> = {}) {
    await open(changes);
    fireEvent.click(screen.getByRole('button', { name: 'Editar datos' }));
    return within(screen.getByRole('dialog', { name: 'Editar datos' }));
  }

  it('envía solo lo que cambió y toma el total de la respuesta', async () => {
    let body: unknown;
    server.use(
      http.patch(api(orderPath), async ({ request }) => {
        body = await request.json();
        // Un total que no sale de la suma: el frontend no lo calcula.
        return HttpResponse.json(buildOrder({ laborCost: 80.5, totalAmount: 999 }));
      }),
    );
    const dialog = await openEdit();
    for (const text of ['Clara Gómez', 'Lucía Técnica', 'La batería dura menos de una hora']) {
      expect(dialog.getByText(text)).toBeInTheDocument();
    }
    expect(save()).toBeDisabled();

    write(/Mano de obra/, '80,5');
    write(/Número de serie/, '');
    write(/Entrega prevista/, '2027-01-15');
    fireEvent.click(save());
    expect(await dialog.findByText(/5 caracteres o más/)).toBeInTheDocument();
    expect(body).toBeUndefined();

    write(/Nota/, 'Diagnóstico terminado');
    fireEvent.click(save());
    expect(await screen.findByText(/\$\s999/)).toBeInTheDocument();
    expect(body).toEqual({
      laborCost: 80.5,
      serialNumber: null,
      deliveryDate: '2027-01-15',
      notes: 'Diagnóstico terminado',
    });
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('marca los datos que no son válidos', async () => {
    const dialog = await openEdit();
    write(/Mano de obra/, '1.500');
    write(/Marca/, ' ');
    write(/Modelo/, 'x'.repeat(51));
    write(/Nota/, 'Corrijo los datos');
    fireEvent.click(save());
    expect(await dialog.findByText(/sin puntos de miles/)).toBeInTheDocument();
    expect(dialog.getByText('Es obligatorio.')).toBeInTheDocument();
    expect(dialog.getByText('Como máximo, 50 caracteres.')).toBeInTheDocument();
  });

  it('muestra en su campo lo que rechaza la API', async () => {
    server.use(
      http.patch(api(orderPath), () =>
        HttpResponse.json(
          {
            code: 'VALIDATION_ERROR',
            message: 'Datos inválidos',
            details: [{ field: 'serialNumber', message: 'Serie rechazada' }],
          },
          { status: 400 },
        ),
      ),
    );
    await openEdit();
    write(/Número de serie/, 'SN-2');
    write(/Nota/, 'Corrijo la serie');
    fireEvent.click(save());
    expect(await screen.findByText('Serie rechazada')).toBeInTheDocument();
    expect(screen.getByLabelText(/Número de serie/)).toBeInvalid();
  });

  it('al cerrar con cambios pide confirmación; sin cambios, no', async () => {
    const dialog = await openEdit();
    write(/Modelo/, 'Latitude 5430');
    fireEvent.click(dialog.getByRole('button', { name: 'Volver' }));
    const discard = within(screen.getByRole('dialog', { name: '¿Descartar los cambios?' }));
    fireEvent.click(discard.getByRole('button', { name: 'Volver' }));
    await waitFor(() => expect(screen.getByLabelText(/Modelo/)).toHaveValue('Latitude 5430'));

    write(/Modelo/, 'Latitude 5420');
    fireEvent.click(dialog.getByRole('button', { name: 'Volver' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('descarta los cambios sin enviarlos', async () => {
    const dialog = await openEdit();
    write(/Nota/, 'Algo');
    fireEvent.click(dialog.getByRole('button', { name: 'Volver' }));
    fireEvent.click(screen.getByRole('button', { name: 'Descartar cambios' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('si otra persona la entregó, avisa y muestra los datos actuales', async () => {
    await openEdit({ status: 'LISTO' });
    write(/Modelo/, 'Latitude 5430');
    write(/Nota/, 'Corrijo el modelo');
    server.use(
      http.get(api(orderPath), () => HttpResponse.json(buildOrder({ status: 'ENTREGADO' }))),
      http.patch(api(orderPath), () => apiFailure(400, 'CANNOT_UPDATE_DELIVERED_ORDER')),
    );
    fireEvent.click(save());
    await waitFor(() => expect(currentStage()).toBe('Entregado'));
    expect(screen.getByText(/Otra persona cambió la orden/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Editar datos' })).not.toBeInTheDocument();
  });
});
