import { screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { buildOrder, tech } from '../../../test/fixtures';
import { renderApp } from '../../../test/renderWithProviders';
import { api, apiFailure, server } from '../../../test/server';
import {
  currentStage,
  actions,
  entry,
  historyOf,
  open,
  openAction,
  order,
  orderPath,
  write,
} from '../testing/orderDetails';
import type { OrderStatus } from '../types';

describe('cambiar el estado', () => {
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
