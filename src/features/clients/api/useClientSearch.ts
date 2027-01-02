import type { QueryState } from '../../../components/Feedback/DataState';
import { useDebounced } from '../../../utils/useDebounced';
import type { Client } from '../types';
import { useGetClientsQuery } from './clientsApi';

/** Con una sola letra saldría casi toda la lista. */
const MIN_LENGTH = 2;

export interface ClientMatches {
  clients: Client[];
  /** Hay más de los que entran: conviene escribir más. */
  hasMore: boolean;
}

/**
 * Busca lo escrito a la vez como parte del nombre y como DNI completo. La API no
 * combina los dos filtros, y un DNI puede tener letras: no se puede adivinar cuál es.
 */
export function useClientSearch(text: string): QueryState<ClientMatches> & { enabled: boolean } {
  const term = text.trim();
  const settled = useDebounced(term);
  const enabled = term.length >= MIN_LENGTH;
  const skip = settled.length < MIN_LENGTH;
  const byDni = useGetClientsQuery({ dni: settled }, { skip });
  const byName = useGetClientsQuery({ name: settled }, { skip });

  const exact = byDni.data?.items;
  const named = byName.data?.items;
  const data = exact &&
    named && {
      clients: [...exact, ...named.filter(({ id }) => !exact.some((client) => client.id === id))],
      hasMore: byName.data!.total > named.length,
    };

  return {
    enabled,
    data,
    error: byDni.error ?? byName.error,
    isFetching: byDni.isFetching || byName.isFetching || settled !== term,
    refetch: () => {
      void byDni.refetch();
      void byName.refetch();
    },
  };
}
