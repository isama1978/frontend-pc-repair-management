import { useRef, type ReactNode } from 'react';
import { Box, Typography } from '@mui/material';
import { useTranslation } from '../../i18n/useTranslation';
import type { Page } from '../../services/types';
import { useUrlParams } from '../../utils/useUrlParams';
import { DataState, type QueryState } from '../Feedback/DataState';
import { EmptyState } from '../Feedback/EmptyState';
import { Pagination } from './Pagination';

interface PagedSectionProps<T> {
  title: string;
  /** Se pide con `page` de `useUrlParams`: esta sección la cambia. */
  query: QueryState<Page<T>>;
  /** Si no hay nada en ninguna página. */
  empty: string;
  children: (items: T[]) => ReactNode;
}

/** Lista paginada al final de una ficha. */
export function PagedSection<T>({ title, query, empty, children }: PagedSectionProps<T>) {
  const t = useTranslation('common');
  // Al pasar de página no hay que volver arriba de todo, sino al título de la lista.
  const { setPage } = useUrlParams({ preventScrollReset: true });
  const titleRef = useRef<HTMLHeadingElement>(null);
  const changePage = (value: number) => {
    setPage(value);
    titleRef.current?.scrollIntoView?.();
  };

  return (
    <section>
      <Typography ref={titleRef} variant="h3" component="h2" sx={{ mb: 2, scrollMarginTop: 16 }}>
        {title}
      </Typography>
      <DataState
        query={query}
        isEmpty={({ items }) => items.length === 0}
        empty={
          query.data?.total ? (
            <EmptyState text={t.emptyPage} label={t.firstPage} action={() => changePage(1)} />
          ) : (
            <EmptyState text={empty} />
          )
        }
      >
        {({ items, limit, total, page }) => (
          <Box aria-busy={query.isFetching} sx={{ opacity: query.isFetching ? 0.6 : 1 }}>
            {children(items)}
            <Pagination page={page} limit={limit} total={total} onChange={changePage} />
          </Box>
        )}
      </DataState>
    </section>
  );
}
