import { useMemo, type ReactNode } from 'react';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider, useColorScheme } from '@mui/material/styles';
import { ThemeContext, type ThemeContextValue } from './ThemeContext';
import { theme } from './theme';

/** Publica el modo que ya administra MUI. No guarda un estado propio. */
function ThemeContextBridge({ children }: { children: ReactNode }) {
  const { mode = 'system', systemMode, setMode } = useColorScheme();
  const resolvedMode = (mode === 'system' ? systemMode : mode) ?? 'light';

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      resolvedMode,
      setMode,
      toggleMode: () => setMode(resolvedMode === 'dark' ? 'light' : 'dark'),
    }),
    [mode, resolvedMode, setMode],
  );

  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function AppThemeProvider({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider theme={theme} defaultMode="system" noSsr disableTransitionOnChange>
      <CssBaseline />
      <ThemeContextBridge>{children}</ThemeContextBridge>
    </ThemeProvider>
  );
}
