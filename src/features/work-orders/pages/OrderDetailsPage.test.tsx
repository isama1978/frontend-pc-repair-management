import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { admin, buildOrder, tech } from '../../../test/fixtures';
import { renderApp } from '../../../test/renderWithProviders';
import { api, apiFailure, server } from '../../../test/server';
import type { OrderDetail, OrderHistoryEntry, OrderStatus } from '../types';

const order = buildOrder();
const orderPath = `/orders/${order.id}`;
const entry: Partial<OrderHistoryEntry> = {
  id: 'h1',
  newStatus: 'REPARANDO',
  createdAt: order.createdAt,
  notes: 'Aprobado',
};
const historyOf = (...entries: Partial<OrderHistoryEntry>[]) =>
  http.get(api(`${orderPath}/history`), () => HttpResponse.json(entries));

const currentStage = () =>
  document.querySelector('[aria-current="step"]')?.textContent;

/** Abre el detalle con un enlace directo. */
async function open(changes: Partial<OrderDetail> = {}, user = tech) {
  server.use(http.get(api(orderPath), () => HttpResponse.json(buildOrder(changes))), historyOf(entry));
  renderApp(orderPath, user);
  await screen.findByRole('heading', { level: 1, name: 'Dell Latitude 5420' });
}

/** Los botones de la orden, sin contar los que se repiten en casi todos los estados. */
const actions = () => {
  const group = screen.queryByRole('group', { name: 'Acciones' });
  return group
    ? within(group)
        .getAllByRole('button')
        .map((button) => button.textContent)
        .filter((name) => name !== 'Editar datos' && name !== 'Cancelar orden')
    : [];
};

/** Abre el diálogo de una acción y devuelve cómo confirmarla. */
function openAction(name: string) {
  fireEvent.click(screen.getByRole('button', { name }));
  const dialog = within(screen.getByRole('dialog', { name }));
  return () => fireEvent.click(dialog.getByRole('button', { name }));
}

const write = (label: RegExp, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

/** El valor que acompaña a una etiqueta de la ficha. */
const fact = (label: string) => screen.getByText(label, { selector: 'dt' }).nextSibling?.textContent;

describe('datos', () => {
  it('muestra folio, avance, falla, ficha e importe', async () => {
    await open({ deliveryDate: '2027-01-05T00:00:00.000Z' });
    expect(screen.getByText('128')).toHaveTextContent('Orden 128');
    expect(screen.getByText('Laptop de Clara Gómez')).toBeInTheDocument();
    expect(currentStage()).toBe('Reparación');
    expect(screen.getByText('La batería dura menos de una hora')).toBeInTheDocument();
    expect(screen.getByText('Batería agotada')).toBeInTheDocument();
    expect(fact('Técnico')).toBe('Lucía Técnica');
    // Es un día: en hora argentina no se corre al 4.
    expect(fact('Entrega prevista')).toBe('05/01/2027');
    const amount = within(screen.getByRole('table'));
    expect(amount.getByRole('row', { name: /Batería Dell × 1.*\$\s70/ })).toBeInTheDocument();
    expect(amount.getByRole('row', { name: /Mano de obra \$\s60/ })).toBeInTheDocument();
    expect(screen.getByText('$ 130')).toBeInTheDocument();
  });

  it('los datos vacíos dicen "Sin datos" y lo que no tiene precio, "Sin presupuesto"', async () => {
    await open({
      status: 'RECIBIDO',
      client: { id: 'c', fullName: null },
      technician: null,
      serialNumber: null,
      technicalDiagnosis: null,
      laborCost: 0,
      totalAmount: 0,
      parts: [],
    });
    for (const label of [
      'Cliente',
      'Técnico',
      'Número de serie',
      'Condición estética',
      'Entrega prevista',
    ]) {
      expect(fact(label)).toBe('Sin datos');
    }
    expect(screen.getByText('Diagnóstico técnico: Sin datos')).toBeInTheDocument();
    expect(screen.getByText('Sin presupuesto')).toBeInTheDocument();
    expect(screen.getByText(/Esta orden no tiene técnico/)).toBeInTheDocument();
  });

  it('cancelada, muestra el motivo en lugar del avance', async () => {
    await open({ status: 'CANCELADO', cancellationReason: 'Rechazó el presupuesto' });
    expect(screen.getByText('Motivo: Rechazó el presupuesto')).toBeInTheDocument();
    expect(currentStage()).toBeUndefined();
  });

  it('entregada, muestra cuándo se entregó y no la fecha prevista', async () => {
    await open({
      status: 'ENTREGADO',
      deliveryDate: '2027-01-05T00:00:00.000Z',
      deliveredAt: '2027-01-08T14:30:00.000Z',
    });
    expect(fact('Entregado el')).toMatch(/08\/01\/2027.*11:30/);
    expect(screen.queryByText('Entrega prevista')).not.toBeInTheDocument();
  });

  it('esperando un repuesto, el avance lo dice', async () => {
    await open({ status: 'ESPERANDO_REPUESTO' });
    expect(currentStage()).toBe('Esperando repuesto');
  });

  it.each([
    [404, 'ORDER_NOT_FOUND'],
    [400, 'INVALID_ID'],
  ])('%i %s muestra "No encontrada", con un enlace al listado', async (status, code) => {
    server.use(
      http.get(api('/orders/:id'), () => apiFailure(status, code)),
      http.get(api('/orders/:id/history'), () => apiFailure(status, code)),
    );
    renderApp('/orders/x', tech);
    expect(await screen.findByRole('heading', { name: 'No encontrada' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver las órdenes' })).toHaveAttribute('href', '/orders');
  });

  it('un administrador puede modificar una orden ajena', async () => {
    await open({}, admin);
    expect(screen.queryByText(/no modificarla/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pasar a prueba' })).toBeInTheDocument();
  });
});

describe('historial', () => {
  /** Como lo envía la API: lo más reciente primero. */
  const changes = (count: number, userId: string | null = tech.id) =>
    Array.from({ length: count }, (_, i) => ({
      ...entry,
      id: `h${i}`,
      userId,
      notes: `Cambio ${count - i}`,
    }));
  const notes = () => screen.queryAllByText(/^Cambio \d+$/).map((note) => note.textContent);

  async function openWith(entries: Partial<OrderHistoryEntry>[], user = tech) {
    server.use(http.get(api(orderPath), () => HttpResponse.json(order)), historyOf(...entries));
    renderApp(orderPath, user);
    await screen.findByText(entries[0].notes!);
  }

  it('muestra los últimos cambios y despliega el resto', async () => {
    await openWith(changes(6));
    expect(notes()).toEqual(['Cambio 6', 'Cambio 5', 'Cambio 4', 'Cambio 3']);
    fireEvent.click(screen.getByRole('button', { name: 'Ver todos (6)' }));
    expect(notes()).toHaveLength(6);
    fireEvent.click(screen.getByRole('button', { name: 'Ver solo los últimos' }));
    expect(notes()).toHaveLength(4);
  });

  it('si entran todos, no ofrece desplegar', async () => {
    await openWith(changes(4));
    expect(notes()).toHaveLength(4);
    expect(screen.queryByRole('button', { name: /Ver todos/ })).not.toBeInTheDocument();
  });

  it('a un técnico le dice quién fue si es él; si no, "Otro usuario"', async () => {
    let asked = false;
    server.use(
      http.get(api('/users/:id'), () => {
        asked = true;
        return apiFailure(403, 'FORBIDDEN');
      }),
    );
    await openWith([...changes(1), { ...entry, id: 'x', userId: admin.id, notes: 'Ajeno' }]);
    const author = (note: string) => screen.getByText(note).nextSibling;
    expect(author('Cambio 1')).toHaveTextContent('En reparación · Lucía Técnica');
    expect(author('Ajeno')).toHaveTextContent('En reparación · Otro usuario');
    expect(asked).toBe(false);
  });

  it('un administrador ve el nombre de cada persona, pedido una sola vez', async () => {
    const asked: unknown[] = [];
    server.use(
      http.get(api('/users/:id'), ({ params }) => {
        asked.push(params.id);
        return params.id === 'diego'
          ? HttpResponse.json({ ...tech, id: 'diego', fullName: 'Diego Técnico' })
          : apiFailure(404, 'USER_NOT_FOUND');
      }),
    );
    await openWith(
      [
        ...changes(6, 'diego').slice(0, 2),
        { ...entry, id: 'x', userId: 'borrado', notes: 'Ajeno' },
        { ...entry, id: 'y', userId: tech.id, notes: 'Del técnico' },
        ...changes(1, 'diego'),
      ],
      admin,
    );
    expect(await screen.findAllByText(/· Diego Técnico/)).toHaveLength(2);
    await waitFor(() =>
      expect(screen.getByText('Ajeno').nextSibling).toHaveTextContent('Otro usuario'),
    );
    expect(screen.getByText('Del técnico').nextSibling).toHaveTextContent('Lucía Técnica');
    fireEvent.click(screen.getByRole('button', { name: /Ver todos/ }));
    expect(screen.getAllByText(/· Diego Técnico/)).toHaveLength(3);
    expect(asked.sort()).toEqual(['borrado', 'diego']);
  });

  it('si falla, el resto del detalle se sigue viendo y se puede reintentar', async () => {
    let fails = true;
    server.use(
      http.get(api(orderPath), () => HttpResponse.json(order)),
      http.get(api(`${orderPath}/history`), () =>
        fails ? apiFailure(500, 'INTERNAL_ERROR') : HttpResponse.json([entry]),
      ),
    );
    renderApp(orderPath, tech);
    const retry = await screen.findByRole('button', { name: 'Reintentar' });
    expect(screen.getByText('Batería agotada')).toBeInTheDocument();
    fails = false;
    fireEvent.click(retry);
    expect(await screen.findByText('Aprobado')).toBeInTheDocument();
  });
});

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

describe('acciones', () => {
  it('se abre con un enlace directo y cambia de estado con una nota', async () => {
    let body: unknown;
    let histories = 0;
    server.use(
      http.get(api(orderPath), () => HttpResponse.json(order)),
      http.get(api(`${orderPath}/history`), () => {
        histories += 1;
        return HttpResponse.json([entry]);
      }),
      http.patch(api(`${orderPath}/status`), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json(buildOrder({ status: 'TESTEANDO' }));
      }),
    );
    renderApp(orderPath, tech);
    expect(await screen.findByRole('heading', { name: 'Dell Latitude 5420' })).toBeVisible();

    const confirm = openAction('Pasar a prueba');
    expect(screen.getByLabelText(/Nota/)).toHaveFocus();
    write(/Nota/, '  abcd ');
    confirm();
    expect(await screen.findByText(/5 caracteres o más/)).toBeInTheDocument();
    expect(body).toBeUndefined();

    write(/Nota/, ' Batería cambiada ');
    confirm();
    await waitFor(() => expect(currentStage()).toBe('Prueba'));
    expect(body).toEqual({ status: 'TESTEANDO', notes: 'Batería cambiada' });
    expect(screen.getByText('Estado actualizado.')).toBeInTheDocument();
    await waitFor(() => expect(histories).toBe(2));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    // Las acciones ya son las del estado nuevo.
    expect(actions()).toEqual(['Marcar como lista', 'Volver a reparación']);
  });

  /** Abre la confirmación para quitar el único repuesto. */
  function askToRemove() {
    fireEvent.click(screen.getByRole('button', { name: 'Quitar repuesto: Batería Dell' }));
    const dialog = within(screen.getByRole('dialog', { name: '¿Quitar el repuesto?' }));
    const click = (name: string) => fireEvent.click(dialog.getByRole('button', { name }));
    return { dialog, click };
  }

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

  it('recarga la orden si otra persona la cambió', async () => {
    let status: 'REPARANDO' | 'TESTEANDO' = 'REPARANDO';
    server.use(
      http.get(api(orderPath), () => HttpResponse.json(buildOrder({ status }))),
      historyOf(entry),
      http.patch(api(`${orderPath}/status`), () => apiFailure(400, 'INVALID_STATUS_TRANSITION')),
    );
    renderApp(orderPath, tech);
    await screen.findByRole('heading', { level: 1 });
    const confirm = openAction('Pasar a prueba');
    write(/Nota/, 'Terminado');
    status = 'TESTEANDO';
    confirm();
    await waitFor(() => expect(currentStage()).toBe('Prueba'));
    expect(screen.getByText(/Otra persona cambió la orden/)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(actions()).toEqual(['Marcar como lista', 'Volver a reparación']);
  });

  it('si otra persona la entregó, avisa aunque ya no haya acciones', async () => {
    let status: 'LISTO' | 'ENTREGADO' = 'LISTO';
    server.use(
      http.get(api(orderPath), () => HttpResponse.json(buildOrder({ status }))),
      historyOf(entry),
      http.patch(api(`${orderPath}/status`), () => apiFailure(400, 'INVALID_STATUS_TRANSITION')),
    );
    renderApp(orderPath, tech);
    await screen.findByRole('heading', { level: 1 });
    const confirm = openAction('Volver a reparación');
    write(/Nota/, 'Falla otra vez');
    status = 'ENTREGADO';
    confirm();
    await waitFor(() => expect(currentStage()).toBe('Entregado'));
    expect(screen.getByText(/Otra persona cambió la orden/)).toBeInTheDocument();
    expect(actions()).toEqual([]);
  });

  it('si falla por otra causa, conserva la nota y permite reintentar', async () => {
    let fails = true;
    server.use(
      http.patch(api(`${orderPath}/status`), () =>
        fails
          ? apiFailure(500, 'INTERNAL_SERVER_ERROR')
          : HttpResponse.json(buildOrder({ status: 'TESTEANDO' })),
      ),
    );
    await open();
    const confirm = openAction('Pasar a prueba');
    write(/Nota/, 'Batería cambiada');
    confirm();
    expect(await within(screen.getByRole('dialog')).findByRole('alert')).toBeInTheDocument();
    expect(screen.getByLabelText(/Nota/)).toHaveValue('Batería cambiada');
    fails = false;
    confirm();
    await waitFor(() => expect(currentStage()).toBe('Prueba'));
  });

  it('al responder un presupuesto pide lo que dijo el cliente', async () => {
    await open({ status: 'PRESUPUESTADO' });
    openAction('Empezar reparación');
    expect(screen.getByLabelText(/Qué respondió el cliente/)).toBeInTheDocument();
  });

  it('al presupuestar muestra el total', async () => {
    await open({ status: 'DIAGNOSTICANDO' });
    openAction('Marcar como presupuestada');
    expect(screen.getByText(/El presupuesto es de \$\s130/)).toBeInTheDocument();
  });

  it.each<[OrderStatus, string | null, string[]]>([
    // estado, acción principal, secundarias
    ['RECIBIDO', 'Empezar diagnóstico', []],
    ['DIAGNOSTICANDO', 'Marcar como presupuestada', []],
    ['PRESUPUESTADO', 'Empezar reparación', ['Esperar repuesto', 'Volver a diagnóstico']],
    ['ESPERANDO_REPUESTO', 'Seguir con la reparación', []],
    ['REPARANDO', 'Pasar a prueba', ['Esperar repuesto']],
    ['TESTEANDO', 'Marcar como lista', ['Volver a reparación']],
    ['LISTO', 'Entregar equipo', ['Volver a reparación']],
    ['ENTREGADO', null, []],
    ['CANCELADO', null, []],
  ])('acciones en %s', async (status, primary, others) => {
    await open({ status });
    expect(actions()).toEqual(primary ? [primary, ...others] : others);
    // También con la orden lista, pero nunca cerrada.
    const closed = status === 'ENTREGADO' || status === 'CANCELADO';
    expect(screen.queryAllByRole('button', { name: 'Editar datos' })).toHaveLength(closed ? 0 : 1);
    expect(screen.queryAllByRole('button', { name: 'Cancelar orden' })).toHaveLength(
      closed || status === 'LISTO' ? 0 : 1,
    );
    const contained = [...document.querySelectorAll('.MuiButton-contained')];
    expect(contained.map((button) => button.textContent)).toEqual(primary ? [primary] : []);
  });

  it('muestra en modo lectura la orden de otro técnico', async () => {
    const foreign = buildOrder({ technician: { id: 'otro', fullName: 'Diego Técnico' } });
    server.use(http.get(api(orderPath), () => HttpResponse.json(foreign)), historyOf(entry));
    renderApp(orderPath, tech);
    expect(await screen.findByText(/es de Diego Técnico/)).toBeInTheDocument();
    expect(actions()).toEqual([]);
    expect(screen.queryByRole('button', { name: /Quitar repuesto/ })).not.toBeInTheDocument();
  });
});
