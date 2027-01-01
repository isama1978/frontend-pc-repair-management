import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AppThemeProvider } from './AppThemeProvider';
import { useThemeContext } from './ThemeContext';

function Probe() {
  const { mode, resolvedMode, toggleMode } = useThemeContext();
  return <button onClick={toggleMode}>{`${mode}: ${resolvedMode}`}</button>;
}

const open = () =>
  render(
    <AppThemeProvider>
      <Probe />
    </AppThemeProvider>,
  );

/** jsdom no tiene `matchMedia`: se simula la preferencia del dispositivo. */
const deviceUses = (mode: 'light' | 'dark') =>
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('dark') && mode === 'dark',
    media: query,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
  }));

beforeEach(() => document.documentElement.removeAttribute('class'));
afterEach(() => vi.unstubAllGlobals());

describe('modo claro y oscuro', () => {
  it.each(['light', 'dark'] as const)('la primera vez usa el del dispositivo: %s', (mode) => {
    deviceUses(mode);
    open();
    expect(screen.getByRole('button')).toHaveTextContent(`system: ${mode}`);
    expect(document.documentElement).toHaveClass(mode);
  });

  it('se alterna y se conserva al volver a abrir', () => {
    deviceUses('dark');
    const { unmount } = open();
    fireEvent.click(screen.getByRole('button'));
    expect(document.documentElement).toHaveClass('light');
    unmount();

    open();
    expect(screen.getByRole('button')).toHaveTextContent('light: light');
  });
});
