export const lightTokens = {
  background: '#F5F3F5', // Porcelana
  surface: '#FFFFFF', // Blanco
  selected: '#EADDE5', // Malva
  text: '#241A21', // Tinta
  textSecondary: '#6A5D66', // Humo
  divider: '#DCD4DA',
  track: '#C9BEC6', // Etapas pendientes
  fill: '#5B2342', // Ciruela: botones y rellenos
  fillHover: '#451931',
  onFill: '#FFFFFF',
  accent: '#5B2342', // Ciruela: texto, folios y avance
  waiting: '#8C5210', // Ocre
  ready: '#2C6653', // Salvia
  error: '#A52F35', // Granate
  onSemantic: '#FFFFFF',
} as const;

export const darkTokens = {
  background: '#1B1218', // Noche ciruela
  surface: '#281B23', // Berenjena
  selected: '#442B3A', // Ciruela profundo
  text: '#F3EBF0', // Porcelana
  textSecondary: '#B5A3AE', // Humo claro
  divider: '#43323D',
  track: '#6A5561',
  fill: '#934A72', // Ciruela vivo
  fillHover: '#A3557F',
  onFill: '#FFFFFF',
  accent: '#D9B3C6', // Malva empolvado
  waiting: '#DFB373', // Ocre claro
  ready: '#93CBB2', // Salvia clara
  error: '#F49694', // Granate claro
  onSemantic: '#1B1218',
} as const;

export type ColorTokens = { [K in keyof typeof lightTokens]: string };

export const fonts = {
  display: "'Newsreader Variable', Georgia, 'Times New Roman', serif",
  body: "'Instrument Sans Variable', system-ui, -apple-system, sans-serif",
} as const;
