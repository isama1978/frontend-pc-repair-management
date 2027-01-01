/** Fecha ISO 8601 en UTC. */
export type IsoDate = string;

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface PageQuery {
  page?: number;
  limit?: number;
}
