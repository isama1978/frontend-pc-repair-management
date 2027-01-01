import { fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { Provider } from 'react-redux';
import { expect, it, vi } from 'vitest';
import { setupStore } from '../../app/store';
import { setLanguage } from '../../features/ui/uiSlice';
import { ConfirmDialog } from './ConfirmDialog';

function open(props: Partial<ComponentProps<typeof ConfirmDialog>> = {}) {
  const store = setupStore();
  store.dispatch(setLanguage('es'));
  const onConfirm = vi.fn();
  const onClose = vi.fn();
  render(
    <Provider store={store}>
      <ConfirmDialog
        open
        title="¿Quitar el repuesto?"
        confirmLabel="Quitar repuesto"
        onConfirm={onConfirm}
        onClose={onClose}
        {...props}
      >
        Vuelve al stock.
      </ConfirmDialog>
    </Provider>,
  );
  return { onConfirm, onClose };
}

it('confirma o vuelve, y empieza en la opción segura', () => {
  const { onConfirm, onClose } = open();
  expect(screen.getByRole('dialog', { name: '¿Quitar el repuesto?' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Volver' })).toHaveFocus();
  fireEvent.click(screen.getByRole('button', { name: 'Quitar repuesto' }));
  expect(onConfirm).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole('button', { name: 'Volver' }));
  expect(onClose).toHaveBeenCalledOnce();
});

it('con un pedido en curso no se cierra ni se repite', () => {
  const { onClose } = open({ isLoading: true });
  fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
  expect(onClose).not.toHaveBeenCalled();
  expect(screen.getByRole('button', { name: 'Quitar repuesto' })).toBeDisabled();
});
