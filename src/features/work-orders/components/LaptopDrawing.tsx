import Box from '@mui/material/Box';

/** Dibujo de línea. Decorativo: el nombre del equipo ya está en el título. */
export function LaptopDrawing() {
  return (
    <Box
      component="svg"
      aria-hidden
      viewBox="0 0 460 300"
      sx={{
        display: 'block',
        width: '100%',
        maxWidth: 460,
        height: 'auto',
        fill: 'none',
        stroke: 'var(--mui-palette-text-primary)',
        strokeWidth: 1.2,
        strokeLinejoin: 'round',
        strokeLinecap: 'round',
        '& .body': { fill: 'var(--mui-palette-background-paper)' },
        '& .accent': {
          fill: 'var(--mui-palette-primary-main)',
          stroke: 'var(--mui-palette-primary-main)',
        },
        '& .cut': { stroke: 'var(--mui-palette-background-paper)' },
      }}
    >
      <path className="body" d="M118 18h224a10 10 0 0110 10v144H108V28a10 10 0 0110-10z" />
      <path d="M120 30h220v130H120z" />
      <path className="body" d="M108 172h244l62 88H46z" />
      <path className="body" d="M46 260h368v5a9 9 0 01-9 9H55a9 9 0 01-9-9z" />
      <path d="M126 182h208l22 32H104z" />
      <path d="M119 192h222M112 203h236M152 182l-16 32M178 182l-10 32M204 182l-4 32M230 182v32M256 182l4 32M282 182l10 32M308 182l16 32" />
      <path className="accent" d="M97 224h266l16 24H81z" />
      <path className="cut" d="M148 224l-10 24M204 224l-4 24M256 224l4 24M312 224l10 24" />
    </Box>
  );
}
