import { useAppSelector } from '../../../app/hooks';
import { isDay, toInstantRange } from '../../../utils/dayRange';
import { useUrlParams } from '../../../utils/useUrlParams';
import { ORDER_STATUSES } from '../domain/orderRules';
import type { OrdersQuery, OrderStatus } from '../types';

const PAGE_SIZE = 20;
const UUID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i;

export type OrdersView = 'all' | 'mine';
/** La API busca por uno u otro dato, siempre exacto. */
export type SearchField = 'dni' | 'serialNumber';

export interface OrderFilters {
  view: OrdersView;
  /** Solo lo usan los administradores, y dentro de "Todas". */
  technicianId: string;
  status: OrderStatus | '';
  from: string;
  to: string;
  searchField: SearchField;
  search: string;
}

/** Filtros del listado de órdenes. Viven en la dirección; lo inválido se ignora. */
export function useOrderFilters() {
  const { params, page, setPage, update } = useUrlParams();
  const isAdmin = useAppSelector((state) => state.auth.user?.role === 'ADMIN');

  const day = (name: string) => {
    const value = params.get(name) ?? '';
    return isDay(value) ? value : '';
  };
  const wantedView = params.get('view');
  const view =
    wantedView === 'all' || wantedView === 'mine' ? wantedView : isAdmin ? 'all' : 'mine';
  const technicianId = params.get('technicianId') ?? '';
  const serialNumber = params.get('serialNumber') ?? '';
  const filters: OrderFilters = {
    view,
    technicianId: isAdmin && view === 'all' && UUID.test(technicianId) ? technicianId : '',
    status: ORDER_STATUSES.find((status) => status === params.get('status')) ?? '',
    from: day('from'),
    to: day('to'),
    searchField: serialNumber ? 'serialNumber' : 'dni',
    search: serialNumber || (params.get('dni') ?? ''),
  };

  const query: OrdersQuery = {
    page,
    limit: PAGE_SIZE,
    technicianId: view === 'mine' ? 'me' : filters.technicianId || undefined,
    status: filters.status || undefined,
    [filters.searchField]: filters.search || undefined,
    ...toInstantRange(filters),
  };

  return {
    filters,
    canFilterByTechnician: isAdmin,
    query,
    setPage,
    setView: (value: OrdersView) => update({ view: value, technicianId: undefined }),
    setTechnician: (id: string) => update({ view: 'all', technicianId: id }),
    setFilters: (changes: Partial<Pick<OrderFilters, 'status' | 'from' | 'to'>>) =>
      update(changes),
    setSearch: (field: SearchField, value: string) =>
      update({ dni: undefined, serialNumber: undefined, [field]: value.trim() }),
    /** Conserva "Todas" o "Mis órdenes". */
    clearFilters: () =>
      update({
        technicianId: undefined,
        status: undefined,
        from: undefined,
        to: undefined,
        dni: undefined,
        serialNumber: undefined,
      }),
  };
}
