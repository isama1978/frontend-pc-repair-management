import { useAppSelector } from '../../../app/hooks';
import { isDay, toInstantRange } from '../../../utils/dayRange';
import { useUrlParams } from '../../../utils/useUrlParams';
import { ORDER_STATUSES } from '../domain/orderRules';
import type { OrdersQuery, OrderStatus } from '../types';

const PAGE_SIZE = 20;

export type OrdersView = 'all' | 'mine';
/** La API busca por uno u otro dato, siempre exacto. */
export type SearchField = 'dni' | 'serialNumber';

export interface OrderFilters {
  view: OrdersView;
  status: OrderStatus | '';
  from: string;
  to: string;
  searchField: SearchField;
  search: string;
}

/** Filtros del listado de órdenes. Viven en la dirección; lo inválido se ignora. */
export function useOrderFilters() {
  const { params, page, setPage, update } = useUrlParams();
  const role = useAppSelector((state) => state.auth.user?.role);

  const day = (name: string) => {
    const value = params.get(name) ?? '';
    return isDay(value) ? value : '';
  };
  const view = params.get('view');
  const serialNumber = params.get('serialNumber') ?? '';
  const filters: OrderFilters = {
    view: view === 'all' || view === 'mine' ? view : role === 'ADMIN' ? 'all' : 'mine',
    status: ORDER_STATUSES.find((status) => status === params.get('status')) ?? '',
    from: day('from'),
    to: day('to'),
    searchField: serialNumber ? 'serialNumber' : 'dni',
    search: serialNumber || (params.get('dni') ?? ''),
  };

  const query: OrdersQuery = {
    page,
    limit: PAGE_SIZE,
    technicianId: filters.view === 'mine' ? 'me' : undefined,
    status: filters.status || undefined,
    [filters.searchField]: filters.search || undefined,
    ...toInstantRange(filters),
  };

  return {
    filters,
    query,
    setPage,
    setView: (value: OrdersView) => update({ view: value }),
    setFilters: (changes: Partial<Pick<OrderFilters, 'status' | 'from' | 'to'>>) =>
      update(changes),
    setSearch: (field: SearchField, value: string) =>
      update({ dni: undefined, serialNumber: undefined, [field]: value.trim() }),
    /** Conserva "Todas" o "Mis órdenes". */
    clearFilters: () =>
      update({
        status: undefined,
        from: undefined,
        to: undefined,
        dni: undefined,
        serialNumber: undefined,
      }),
  };
}
