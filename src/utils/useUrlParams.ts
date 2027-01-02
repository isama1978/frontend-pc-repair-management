import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';

/**
 * Filtros de un listado en la dirección: se pueden recargar, compartir y
 * recuperar con "atrás". Cambiar cualquiera vuelve a la primera página.
 * Con `preventScrollReset`, sin volver arriba de todo.
 */
export function useUrlParams({ preventScrollReset = false } = {}) {
  const [params, setParams] = useSearchParams();

  const update = useCallback(
    (changes: Record<string, string | undefined>) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.delete('page');
          for (const [name, value] of Object.entries(changes)) {
            if (value) next.set(name, value);
            else next.delete(name);
          }
          return next;
        },
        { preventScrollReset },
      ),
    [setParams, preventScrollReset],
  );

  // Una dirección escrita a mano puede traer cualquier cosa.
  const rawPage = params.get('page') ?? '';
  const page = /^[1-9]\d{0,5}$/.test(rawPage) ? Number(rawPage) : 1;
  const setPage = useCallback(
    (value: number) => update({ page: value > 1 ? String(value) : undefined }),
    [update],
  );

  return { params, page, setPage, update };
}
