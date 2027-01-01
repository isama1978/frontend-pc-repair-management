import type { Location } from 'react-router-dom';

/** Lo que `ProtectedRoute` le pasa al ingreso: la página que se quería abrir. */
export const wantedState = ({ pathname, search, hash }: Location) => ({
  from: `${pathname}${search}${hash}`,
});

/** A dónde ir después de ingresar. Sin una página pedida, al inicio. */
export function wantedPath(state: unknown): string {
  const from = (state as { from?: unknown } | null)?.from;
  return typeof from === 'string' ? from : '/';
}
