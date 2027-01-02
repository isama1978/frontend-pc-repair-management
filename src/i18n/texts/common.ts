const es = {
  retry: 'Reintentar',
  search: 'Buscar',
  clearSearch: 'Quitar búsqueda',
  noData: 'Sin datos',
  loading: 'Cargando…',
  slowServer: 'El servidor está demorando. Si estaba inactivo, puede tardar cerca de un minuto en arrancar.',
  goHome: 'Ir al inicio',
  goBack: 'Volver',
  requiredField: 'Es obligatorio.',
  tooLong: (max: number) => `Como máximo, ${max} caracteres.`,
  invalidEmail: 'Ingresá un correo electrónico válido.',
  pagination: 'Páginas',
  range: (from: number, to: number, total: number) => `${from} a ${to} de ${total}`,
  previousPage: 'Página anterior',
  nextPage: 'Página siguiente',
};

const en: typeof es = {
  retry: 'Retry',
  search: 'Search',
  clearSearch: 'Clear search',
  noData: 'No data',
  loading: 'Loading…',
  slowServer: 'The server is taking a while. If it was idle, it can take about a minute to start.',
  goHome: 'Go to home',
  goBack: 'Go back',
  requiredField: 'It is required.',
  tooLong: (max) => `${max} characters at most.`,
  invalidEmail: 'Enter a valid email address.',
  pagination: 'Pages',
  range: (from, to, total) => `${from} to ${to} of ${total}`,
  previousPage: 'Previous page',
  nextPage: 'Next page',
};

export const common = { es, en };
