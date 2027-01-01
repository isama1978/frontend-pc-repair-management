# Guía de estilos: Ciruela

Diseño visual del **gestor de taller de reparación de PCs**, en modo claro y oscuro. Contiene las reglas de diseño y el código completo del tema de MUI. Está pensada para copiarse al repositorio del frontend y darle contexto a la IA, junto con `guia-frontend.md`.

- **Versión:** 01/01/2027. Aprobada por Mauro en claro y oscuro.
- **Maquetas:** [Estilos para el gestor de taller](https://claude.ai/artifact/8VjD3gvsd1Qyw1wZQZoDpV) (enlace privado).
- **Probada con:** React 19.3, Vite 8.4, TypeScript 7.1 y MUI 9.6. Compila sin errores.

**Contenido:** [1. Idea](#1-idea) · [2. Reglas para la IA](#2-reglas-para-la-ia) · [3. Color](#3-color) · [4. Tipografía](#4-tipografía) · [5. Espacio y forma](#5-espacio-y-forma) · [6. Estados de una orden](#6-estados-de-una-orden) · [7. Componentes](#7-componentes) · [8. Pantallas](#8-pantallas) · [9. Código del tema](#9-código-del-tema) · [10. Pendientes](#10-pendientes)

## 1. Idea

La app se ve como el catálogo de una galería: cada equipo es una pieza, con su número, su nombre y su dibujo. La elegancia sale de la tipografía y del espacio, no de los adornos.

- **Un solo acento.** El ciruela marca lo importante. Si todo es ciruela, nada lo es.
- **Líneas en lugar de cajas.** El contenido se separa con espacio y líneas de 1 px. Hay tarjeta solo cuando algo debe destacarse, como el importe.
- **Números protagonistas.** El folio y el total van en serif fina y grande.
- **El oscuro no es una inversión.** Es la misma idea de noche, con fondo ciruela casi negro y acentos más claros.

## 2. Reglas para la IA

1. Usar siempre los colores del tema (`sx={{ color: 'brand.accent' }}`). Nunca escribir un color hexadecimal en un componente.
2. **No usar `primary.main` para texto, íconos ni líneas.** En oscuro no contrasta lo suficiente. Para eso está `brand.accent`; `primary.main` es solo para rellenos.
3. No usar sombras, degradados, transparencias tipo vidrio ni efecto ripple.
4. No agregar tarjetas para agrupar. Probar primero con espacio y un título.
5. Un solo botón `contained` por vista: la acción principal. Las demás van en `outlined` o `text`.
6. Serif solo en títulos, folios y totales. Nunca en botones, etiquetas, tablas ni párrafos.
7. No escribir textos en mayúsculas sostenidas ni con letras separadas.
8. El color nunca es la única señal: un estado o un error siempre lleva su texto.
9. Toda pantalla nueva se revisa en claro, en oscuro y a 390 px de ancho.
10. En estilos que dependen del modo, usar `theme.vars.palette` y no `theme.palette`: el segundo no cambia al pasar a oscuro.
11. Textos en español rioplatense, breves y en minúscula inicial normal: "Nueva orden", no "Nueva Orden".

## 3. Color

| Uso | En MUI | Claro | Oscuro |
|---|---|---|---|
| Fondo de la página | `background.default` | `#F5F3F5` | `#1B1218` |
| Tarjetas, diálogos y menús | `background.paper` | `#FFFFFF` | `#281B23` |
| Fondo de lo seleccionado | `brand.selected` | `#EADDE5` | `#442B3A` |
| Texto principal | `text.primary` | `#241A21` | `#F3EBF0` |
| Texto secundario y etiquetas | `text.secondary` | `#6A5D66` | `#B5A3AE` |
| Líneas entre filas | `divider` | `#DCD4DA` | `#43323D` |
| Etapas pendientes | `brand.track` | `#C9BEC6` | `#6A5561` |
| Relleno de botones y dibujos | `primary.main` | `#5B2342` | `#934A72` |
| Relleno al pasar el mouse | `primary.dark` | `#451931` | `#A3557F` |
| Texto sobre el relleno | `primary.contrastText` | `#FFFFFF` | `#FFFFFF` |
| Texto de acento, folios y avance | `brand.accent` | `#5B2342` | `#D9B3C6` |
| Espera o stock bajo | `warning.main` | `#8C5210` | `#DFB373` |
| Listo o guardado | `success.main` | `#2C6653` | `#93CBB2` |
| Error o acción destructiva | `error.main` | `#A52F35` | `#F49694` |

- Estos textos superan el contraste 4,5:1 sobre el fondo, las superficies y lo seleccionado, en ambos modos.
- `divider` y `track` son decorativos. No deben ser la única forma de transmitir un dato.
- En claro, `primary.main` y `brand.accent` coinciden. En oscuro no, y por eso existen los dos.

## 4. Tipografía

**Newsreader** para títulos, folios y totales, en peso 300. **Instrument Sans** para todo lo demás, en pesos 400, 500 y 600. Se instalan como paquetes, sin depender de Google Fonts.

| Variante | Fuente | Tamaño | Uso |
|---|---|---|---|
| `h1` | Newsreader | 44 a 64 px | Título de un listado |
| `h2` | Newsreader | 32 a 46 px | Nombre del equipo en el detalle |
| `h3` | Newsreader | 28 px | Título de sección |
| `h4` | Newsreader | 24 px | Título menor |
| `folioLarge` | Newsreader | 72 a 112 px | Folio en el detalle |
| `folio` | Newsreader | 34 px | Folio en un listado |
| `amount` | Newsreader | 44 px | Total |
| `lead` | Instrument Sans | 17 px | Falla, diagnóstico y bajadas |
| `subtitle1` | Instrument Sans 500 | 17 px | Nombre del equipo en un listado |
| `body1` | Instrument Sans | 15 px | Texto general |
| `body2` | Instrument Sans | 14 px | Etiquetas y datos secundarios |
| `caption` | Instrument Sans | 13 px | Ayudas. Es el tamaño mínimo |

- Las variantes son de estilo: la etiqueta HTML se elige con `component`. Cada pantalla tiene un solo `h1`. En el detalle es `<Typography variant="h2" component="h1">`.
- Los números usan cifras del mismo ancho, para que los importes queden alineados. Ya está en el tema.
- Los importes van alineados a la derecha y con formato `es-AR`: `$ 185.000`. El símbolo es una convención del frontend, porque la API no define la moneda.

## 5. Espacio y forma

- **Unidad:** 8 px (`theme.spacing(1)`).
- **Márgenes laterales:** 20 px en celular y 64 px en escritorio. Ancho máximo: 1440 px.
- **Entre secciones:** 40 px. Entre un título y su contenido: 8 a 16 px.
- **Esquinas:** 2 px en todo.
- **Líneas:** 1 px. `divider` entre filas; `text.secondary` bajo el encabezado de una tabla.
- **Profundidad:** por tono de superficie. Los diálogos y menús suman un borde de 1 px.
- **Zona táctil:** 44 px como mínimo. Los botones miden 48 px.
- **Movimiento:** solo las transiciones propias de MUI. Nada que rebote ni aparezca al desplazarse.

## 6. Estados de una orden

Son nueve estados, pero no nueve colores. **El color avisa qué hacer; los siete tramos muestran la etapa.**

| Estado de la API | Texto | Tramos | Color |
|---|---|---|---|
| `RECIBIDO` | Recibido | 1 de 7 | `brand.accent` |
| `DIAGNOSTICANDO` | En diagnóstico | 2 de 7 | `brand.accent` |
| `PRESUPUESTADO` | Presupuestado | 3 de 7 | `brand.accent` |
| `ESPERANDO_REPUESTO` | Esperando repuesto | 4 de 7 | `warning.main` |
| `REPARANDO` | En reparación | 4 de 7 | `brand.accent` |
| `TESTEANDO` | En prueba | 5 de 7 | `brand.accent` |
| `LISTO` | Listo para retirar | 6 de 7 | `success.main` |
| `ENTREGADO` | Entregado | 7 de 7 | `text.secondary` |
| `CANCELADO` | Cancelado | 0 de 7 | `text.secondary` |

- `ESPERANDO_REPUESTO` comparte tramo con `REPARANDO`, porque es una pausa de esa etapa.
- Una orden cancelada no indica en qué etapa estaba. En su detalle se reemplaza el avance por el motivo de cancelación.

## 7. Componentes

| Componente | Cómo se usa |
|---|---|
| Acción principal | `<Button variant="contained">` |
| Acción secundaria | `<Button variant="outlined">` |
| Acción menor | `<Button>` |
| Cancelar una orden | `<Button color="error">`. Dentro del diálogo que lo confirma, `variant="contained"` |
| Campo | `<TextField>`. Solo línea inferior, con etiqueta siempre visible |
| Error de un campo | `error` y `helperText` con el mensaje de la API |
| Filtros | `ToggleButtonGroup`, por ejemplo "Todas" y "Mis órdenes" |
| Navegación | `Tabs` en la barra superior, con una línea de 1 px bajo la sección activa |
| Tabla | `Table` sobre el fondo, sin `Paper`. Filas con `hover` si se pueden abrir |
| Tabla angosta | `TableContainer` con desplazamiento horizontal |
| Importe | `Paper` con relleno de 28 px: renglones, línea y total en `amount` |
| Aviso | `Alert`, con borde y sin fondo de color |
| Carga | `Skeleton` con la forma del contenido. `LinearProgress` para el primer pedido, que puede demorar cerca de un minuto |
| Sin resultados | Una frase en `lead` y la acción que corresponda. Sin ilustración |
| Stock bajo o agotado | Texto en `warning.main` o `error.main` junto a la cantidad |
| Íconos | `@mui/icons-material` en versión `Outlined`, 20 px. Si no tienen texto al lado, con `aria-label` |

**Dibujos de equipos.** Línea de 1,2 px, sin sombras, visto de frente, con una sola parte rellena en ciruela. `equipmentType` es texto libre, así que solo se dibuja lo que se reconoce; para lo demás no se muestra nada.

## 8. Pantallas

Las dos primeras están aprobadas en las maquetas. Las otras siguen los mismos criterios y todavía no se diseñaron.

| Pantalla | Estructura |
|---|---|
| Listado de órdenes ✅ | Barra superior; `h1` "Órdenes" y "Nueva orden" a la derecha; filtros y buscador por DNI o número de serie; tabla con folio, equipo, cliente, estado, ingreso y total |
| Detalle de una orden ✅ | `folioLarge`, nombre del equipo, cliente y acciones a la izquierda; dibujo a la derecha; avance de siete tramos; falla, diagnóstico y ficha junto al importe; historial al final |
| Ingreso | Una columna angosta y centrada: nombre de la app, dos campos y un botón. Mucho aire |
| Nueva orden | Una columna de hasta 640 px, en dos pasos: cliente y equipo |
| Clientes, inventario y usuarios | La misma estructura que el listado de órdenes |
| Ficha de un cliente o repuesto | La misma jerarquía que el detalle, sin folio ni dibujo |

Las acciones del detalle dependen del estado y del usuario. Ver la sección 4 de `guia-frontend.md`.

## 9. Código del tema

### Instalación

```bash
npm install @mui/material @emotion/react @emotion/styled @mui/icons-material \
  @fontsource-variable/newsreader @fontsource-variable/instrument-sans
```

```text
src/
  main.tsx
  theme/
    tokens.ts             colores y fuentes
    mui.d.ts              tipos de lo que se agrega al tema
    theme.ts              tema de MUI, claro y oscuro
    ThemeContext.ts       contexto y hook
    AppThemeProvider.tsx  proveedor
    orderStatus.ts        texto, tramo y color de cada estado
  components/
    OrderProgress.tsx
    LaptopDrawing.tsx
```

### Cómo funciona el modo

- MUI guarda la elección en `localStorage` (`mui-mode`) y pone la clase `light` o `dark` en `<html>`. Los colores son variables CSS que cambian con esa clase.
- `ThemeContext` **no guarda otro estado**: solo publica el de MUI con una interfaz propia. Así no hay dos fuentes de verdad y los componentes no dependen de MUI para conocer el modo.
- La primera vez se usa el modo del dispositivo.

```tsx
const { resolvedMode, toggleMode } = useThemeContext();

<IconButton
  onClick={toggleMode}
  aria-label={resolvedMode === 'dark' ? 'Usar modo claro' : 'Usar modo oscuro'}
>
  {resolvedMode === 'dark' ? <LightModeOutlined /> : <DarkModeOutlined />}
</IconButton>;
```

### Archivos

**`src/theme/tokens.ts`**

```ts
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
```

**`src/theme/mui.d.ts`**

```ts
import type { CSSProperties } from 'react';
import type {} from '@mui/material/themeCssVarsAugmentation';

interface BrandPalette {
  /** Ciruela para texto, folios, íconos activos y avance. */
  accent: string;
  /** Fondo de lo seleccionado. */
  selected: string;
  /** Etapas que todavía no se alcanzaron. */
  track: string;
}

interface CustomVariants {
  folio: CSSProperties;
  folioLarge: CSSProperties;
  amount: CSSProperties;
  lead: CSSProperties;
}

declare module '@mui/material/styles' {
  interface Palette {
    brand: BrandPalette;
  }
  interface PaletteOptions {
    brand?: BrandPalette;
  }
  interface TypographyVariants extends CustomVariants {}
  interface TypographyVariantsOptions extends Partial<CustomVariants> {}
}

declare module '@mui/material/Typography' {
  interface TypographyPropsVariantOverrides {
    folio: true;
    folioLarge: true;
    amount: true;
    lead: true;
  }
}
```

**`src/theme/theme.ts`**

```ts
import { createTheme, type Shadows } from '@mui/material/styles';
import { darkTokens, fonts, lightTokens, type ColorTokens } from './tokens';

const buildPalette = (t: ColorTokens) => ({
  primary: { main: t.fill, dark: t.fillHover, light: t.accent, contrastText: t.onFill },
  secondary: { main: t.textSecondary, contrastText: t.background },
  warning: { main: t.waiting, contrastText: t.onSemantic },
  success: { main: t.ready, contrastText: t.onSemantic },
  error: { main: t.error, contrastText: t.onSemantic },
  info: { main: t.accent, contrastText: t.onSemantic },
  background: { default: t.background, paper: t.surface },
  text: { primary: t.text, secondary: t.textSecondary },
  divider: t.divider,
  brand: { accent: t.accent, selected: t.selected, track: t.track },
});

const display = {
  fontFamily: fonts.display,
  fontWeight: 300,
  letterSpacing: '-0.02em',
} as const;

export const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'class' },
  colorSchemes: {
    light: { palette: buildPalette(lightTokens) },
    dark: { palette: buildPalette(darkTokens) },
  },

  spacing: 8,
  shape: { borderRadius: 2 },
  shadows: Array(25).fill('none') as Shadows,

  typography: {
    fontFamily: fonts.body,
    fontWeightRegular: 400,
    fontWeightMedium: 500,
    fontWeightBold: 600,
    h1: { ...display, fontSize: 'clamp(2.75rem, 1.9rem + 3.4vw, 4rem)', lineHeight: 1 },
    h2: { ...display, fontSize: 'clamp(2rem, 1.5rem + 2vw, 2.875rem)', lineHeight: 1.05 },
    h3: { ...display, fontSize: '1.75rem', lineHeight: 1.2 },
    h4: { ...display, fontSize: '1.5rem', lineHeight: 1.25 },
    h5: { fontSize: '1.0625rem', fontWeight: 500, lineHeight: 1.4 },
    h6: { fontSize: '0.9375rem', fontWeight: 600, lineHeight: 1.4 },
    subtitle1: { fontSize: '1.0625rem', fontWeight: 500, lineHeight: 1.4 },
    subtitle2: { fontSize: '0.9375rem', fontWeight: 500, lineHeight: 1.5 },
    body1: { fontSize: '0.9375rem', lineHeight: 1.5 },
    body2: { fontSize: '0.875rem', lineHeight: 1.5 },
    caption: { fontSize: '0.8125rem', lineHeight: 1.45 },
    button: { fontSize: '0.9375rem', fontWeight: 500, lineHeight: 1.5, textTransform: 'none' },
    lead: { fontFamily: fonts.body, fontSize: '1.0625rem', lineHeight: 1.5 },
    folio: { ...display, fontSize: '2.125rem', lineHeight: 1 },
    folioLarge: { ...display, fontSize: 'clamp(4.5rem, 3rem + 5vw, 7rem)', lineHeight: 0.9 },
    amount: { ...display, fontSize: '2.75rem', lineHeight: 1 },
  },

  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: { fontVariantNumeric: 'lining-nums tabular-nums' },
      },
    },
    MuiTypography: {
      defaultProps: {
        variantMapping: { lead: 'p', folio: 'span', folioLarge: 'span', amount: 'span' },
      },
    },

    // Acciones
    MuiButtonBase: {
      defaultProps: { disableRipple: true },
      styleOverrides: {
        root: ({ theme }) => ({
          '&.Mui-focusVisible': {
            outline: `2px solid ${theme.vars.palette.brand.accent}`,
            outlineOffset: 3,
          },
        }),
      },
    },
    MuiButton: {
      styleOverrides: {
        root: { minHeight: 48, padding: '11px 24px' },
        sizeSmall: { minHeight: 40, padding: '7px 16px' },
        text: { paddingInline: 8 },
      },
      variants: [
        {
          // En oscuro, primary.main no contrasta lo suficiente como texto.
          props: { variant: 'outlined', color: 'primary' },
          style: ({ theme }) => ({
            color: theme.vars.palette.brand.accent,
            borderColor: theme.vars.palette.brand.accent,
            '&:hover': { backgroundColor: theme.vars.palette.brand.selected },
          }),
        },
        {
          props: { variant: 'text', color: 'primary' },
          style: ({ theme }) => ({
            color: theme.vars.palette.brand.accent,
            '&:hover': { backgroundColor: theme.vars.palette.brand.selected },
          }),
        },
      ],
    },
    MuiIconButton: {
      styleOverrides: { root: { width: 44, height: 44, borderRadius: 2 } },
    },
    MuiLink: {
      styleOverrides: {
        root: ({ theme }) => ({
          color: theme.vars.palette.brand.accent,
          textDecorationColor: 'currentColor',
          textUnderlineOffset: '0.2em',
        }),
      },
    },

    // Superficies
    MuiPaper: {
      defaultProps: { elevation: 0 },
      styleOverrides: { root: { backgroundImage: 'none' } },
    },
    MuiAppBar: {
      defaultProps: { position: 'static', color: 'transparent', elevation: 0 },
    },
    MuiDialog: {
      styleOverrides: {
        paper: ({ theme }) => ({
          padding: theme.spacing(1),
          border: `1px solid ${theme.vars.palette.divider}`,
        }),
      },
    },
    MuiDialogTitle: {
      styleOverrides: { root: { ...display, fontSize: '1.75rem', lineHeight: 1.2 } },
    },
    MuiDialogActions: {
      styleOverrides: { root: { padding: '8px 24px 20px', gap: 8 } },
    },
    MuiMenu: {
      styleOverrides: {
        paper: ({ theme }) => ({ border: `1px solid ${theme.vars.palette.divider}` }),
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: ({ theme }) => ({
          minHeight: 44,
          '&.Mui-selected, &.Mui-selected:hover, &.Mui-selected.Mui-focusVisible': {
            backgroundColor: theme.vars.palette.brand.selected,
          },
        }),
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: ({ theme }) => ({
          backgroundColor: theme.vars.palette.text.primary,
          color: theme.vars.palette.background.default,
          fontSize: '0.8125rem',
        }),
      },
    },

    // Formularios: solo una línea inferior
    MuiTextField: {
      defaultProps: { variant: 'standard', fullWidth: true },
    },
    MuiInputBase: {
      styleOverrides: {
        // 16 px en pantallas chicas: iOS amplía la página con menos.
        input: ({ theme }) => ({ [theme.breakpoints.down('sm')]: { fontSize: '1rem' } }),
      },
    },
    MuiInput: {
      styleOverrides: {
        root: ({ theme }) => ({
          minHeight: 44,
          '&::before, &:hover:not(.Mui-disabled, .Mui-error)::before': {
            borderBottom: `1px solid ${theme.vars.palette.text.secondary}`,
          },
          '&:not(.Mui-error)::after': { borderBottomColor: theme.vars.palette.brand.accent },
        }),
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: ({ theme }) => ({
          '&.Mui-focused:not(.Mui-error)': { color: theme.vars.palette.brand.accent },
        }),
      },
    },
    MuiFormLabel: {
      styleOverrides: {
        root: ({ theme }) => ({
          '&.Mui-focused:not(.Mui-error)': { color: theme.vars.palette.brand.accent },
        }),
      },
    },
    MuiCheckbox: {
      styleOverrides: {
        root: ({ theme }) => ({
          '&.Mui-checked, &.MuiCheckbox-indeterminate': { color: theme.vars.palette.brand.accent },
        }),
      },
    },
    MuiRadio: {
      styleOverrides: {
        root: ({ theme }) => ({
          '&.Mui-checked': { color: theme.vars.palette.brand.accent },
        }),
      },
    },

    // Filtros y navegación
    MuiToggleButtonGroup: {
      styleOverrides: { root: { gap: 4 } },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: ({ theme }) => ({
          minHeight: 44,
          padding: '9px 18px',
          border: 0,
          borderRadius: 2,
          color: theme.vars.palette.text.secondary,
          '&.Mui-selected, &.Mui-selected:hover': {
            color: theme.vars.palette.brand.accent,
            backgroundColor: theme.vars.palette.brand.selected,
          },
        }),
      },
    },
    MuiTabs: {
      styleOverrides: {
        indicator: ({ theme }) => ({
          height: 1,
          backgroundColor: theme.vars.palette.brand.accent,
        }),
      },
    },
    MuiTab: {
      styleOverrides: {
        root: ({ theme }) => ({
          minWidth: 0,
          paddingInline: 0,
          marginRight: theme.spacing(4),
          fontWeight: 400,
          '&.Mui-selected': { color: theme.vars.palette.text.primary },
        }),
      },
    },

    // Tablas
    MuiTableCell: {
      styleOverrides: {
        root: ({ theme }) => ({
          padding: '15px 16px 15px 0',
          fontSize: '0.9375rem',
          borderBottom: `1px solid ${theme.vars.palette.divider}`,
          '&:last-of-type': { paddingRight: 0 },
        }),
        head: ({ theme }) => ({
          paddingBlock: 10,
          fontSize: '0.875rem',
          fontWeight: 400,
          color: theme.vars.palette.text.secondary,
          borderBottomColor: theme.vars.palette.text.secondary,
        }),
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: ({ theme }) => ({
          '&.MuiTableRow-hover:hover': {
            backgroundColor: `color-mix(in srgb, ${theme.vars.palette.brand.selected} 45%, transparent)`,
          },
        }),
      },
    },

    // Avisos
    MuiAlert: {
      defaultProps: { variant: 'outlined' },
      styleOverrides: {
        root: ({ theme }) => ({
          color: theme.vars.palette.text.primary,
          backgroundColor: theme.vars.palette.background.paper,
        }),
      },
    },
    MuiSkeleton: {
      defaultProps: { animation: 'wave' },
      styleOverrides: {
        root: ({ theme }) => ({ backgroundColor: theme.vars.palette.brand.selected }),
      },
    },
    MuiCircularProgress: {
      styleOverrides: {
        root: ({ theme }) => ({ color: theme.vars.palette.brand.accent }),
      },
    },
    MuiLinearProgress: {
      styleOverrides: {
        root: ({ theme }) => ({ height: 2, backgroundColor: theme.vars.palette.brand.track }),
        bar: ({ theme }) => ({ backgroundColor: theme.vars.palette.brand.accent }),
      },
    },
  },
});
```

**`src/theme/ThemeContext.ts`**

```ts
import { createContext, useContext } from 'react';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface ThemeContextValue {
  /** Lo que eligió la persona. */
  mode: ThemeMode;
  /** Lo que se ve: si eligió "system", el modo del dispositivo. */
  resolvedMode: 'light' | 'dark';
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
}

export const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useThemeContext(): ThemeContextValue {
  const value = useContext(ThemeContext);
  if (!value) {
    throw new Error('useThemeContext debe usarse dentro de AppThemeProvider');
  }
  return value;
}
```

`<ThemeContext value>` requiere React 19. En React 18 es `<ThemeContext.Provider value>`.

**`src/theme/AppThemeProvider.tsx`**

```tsx
import { useMemo, type ReactNode } from 'react';
import CssBaseline from '@mui/material/CssBaseline';
import { ThemeProvider, useColorScheme } from '@mui/material/styles';
import { ThemeContext, type ThemeContextValue } from './ThemeContext';
import { theme } from './theme';

/** Publica el modo que ya administra MUI. No guarda un estado propio. */
function ThemeContextBridge({ children }: { children: ReactNode }) {
  const { mode = 'system', systemMode, setMode } = useColorScheme();
  const resolvedMode = (mode === 'system' ? systemMode : mode) ?? 'light';

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      resolvedMode,
      setMode,
      toggleMode: () => setMode(resolvedMode === 'dark' ? 'light' : 'dark'),
    }),
    [mode, resolvedMode, setMode],
  );

  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function AppThemeProvider({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider theme={theme} defaultMode="system" noSsr disableTransitionOnChange>
      <CssBaseline />
      <ThemeContextBridge>{children}</ThemeContextBridge>
    </ThemeProvider>
  );
}
```

**`src/main.tsx`**

```tsx
import '@fontsource-variable/instrument-sans/wght.css';
import '@fontsource-variable/newsreader/opsz.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { AppThemeProvider } from './theme/AppThemeProvider';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppThemeProvider>
      <App />
    </AppThemeProvider>
  </StrictMode>,
);
```

**`index.html`**, dentro de `<head>`. Evita un destello blanco al abrir la app en oscuro. Los dos colores repiten `background` de `tokens.ts`: si cambian ahí, hay que cambiarlos también acá.

```html
<style>
  html { background: #F5F3F5; }
  html.dark { background: #1B1218; }
</style>
<script>
  // Aplica el modo guardado antes de que cargue React, para evitar un destello.
  (function () {
    var mode = 'system';
    try { mode = localStorage.getItem('mui-mode') || mode; } catch (e) {}
    var dark = mode === 'dark' ||
      (mode === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.add(dark ? 'dark' : 'light');
  })();
</script>
```

Si ya se copiaron los tipos de `guia-frontend.md`, importar `OrderStatus` desde ahí en lugar de volver a definirlo.

**`src/theme/orderStatus.ts`**

```ts
export type OrderStatus =
  | 'RECIBIDO'
  | 'DIAGNOSTICANDO'
  | 'PRESUPUESTADO'
  | 'ESPERANDO_REPUESTO'
  | 'REPARANDO'
  | 'TESTEANDO'
  | 'LISTO'
  | 'ENTREGADO'
  | 'CANCELADO';

export const ORDER_STAGES = [
  'Recibido',
  'Diagnóstico',
  'Presupuesto',
  'Reparación',
  'Prueba',
  'Listo',
  'Entregado',
] as const;

interface StatusStyle {
  label: string;
  /** Etapas alcanzadas, de 0 a 7. */
  reached: number;
  /** Ruta del color en la paleta, para usar en `sx`. */
  color: 'brand.accent' | 'warning.main' | 'success.main' | 'text.secondary';
}

export const ORDER_STATUS_STYLE: Record<OrderStatus, StatusStyle> = {
  RECIBIDO: { label: 'Recibido', reached: 1, color: 'brand.accent' },
  DIAGNOSTICANDO: { label: 'En diagnóstico', reached: 2, color: 'brand.accent' },
  PRESUPUESTADO: { label: 'Presupuestado', reached: 3, color: 'brand.accent' },
  ESPERANDO_REPUESTO: { label: 'Esperando repuesto', reached: 4, color: 'warning.main' },
  REPARANDO: { label: 'En reparación', reached: 4, color: 'brand.accent' },
  TESTEANDO: { label: 'En prueba', reached: 5, color: 'brand.accent' },
  LISTO: { label: 'Listo para retirar', reached: 6, color: 'success.main' },
  ENTREGADO: { label: 'Entregado', reached: 7, color: 'text.secondary' },
  CANCELADO: { label: 'Cancelado', reached: 0, color: 'text.secondary' },
};
```

**`src/components/OrderProgress.tsx`**

```tsx
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import { ORDER_STAGES, ORDER_STATUS_STYLE, type OrderStatus } from '../theme/orderStatus';

function Segment({ reached, color }: { reached: boolean; color: string }) {
  return (
    <Box
      aria-hidden
      sx={{ flex: 1, height: reached ? 3 : '1px', bgcolor: reached ? color : 'brand.track' }}
    />
  );
}

/** Versión compacta: nombre del estado y siete tramos. Para listados. */
export function OrderStatusCell({ status }: { status: OrderStatus }) {
  const { label, reached, color } = ORDER_STATUS_STYLE[status];
  return (
    <Box sx={{ display: 'grid', gap: '9px' }}>
      <Typography sx={{ color, fontWeight: 500 }}>{label}</Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: '3px', width: 132, height: 3 }}>
        {ORDER_STAGES.map((stage, i) => (
          <Segment key={stage} reached={i < reached} color={color} />
        ))}
      </Box>
    </Box>
  );
}

/** Versión completa: cada tramo con su nombre. Para el detalle. */
export function OrderProgress({ status }: { status: OrderStatus }) {
  const { reached, color } = ORDER_STATUS_STYLE[status];
  return (
    <Box
      component="ol"
      sx={{
        display: 'grid',
        gridTemplateColumns: { xs: 'repeat(auto-fit, minmax(90px, 1fr))', md: 'repeat(7, 1fr)' },
        gap: '12px 6px',
        listStyle: 'none',
        m: 0,
        p: 0,
      }}
    >
      {ORDER_STAGES.map((stage, i) => {
        const current = i === reached - 1;
        return (
          <Box component="li" key={stage} aria-current={current ? 'step' : undefined}>
            <Box sx={{ display: 'flex', alignItems: 'center', height: 3, mb: 1.25 }}>
              <Segment reached={i < reached} color={color} />
            </Box>
            <Typography
              variant="body2"
              sx={{
                color: current ? color : i < reached ? 'text.primary' : 'text.secondary',
                fontWeight: current ? 600 : 400,
              }}
            >
              {stage}
            </Typography>
          </Box>
        );
      })}
    </Box>
  );
}
```

**`src/components/LaptopDrawing.tsx`**

```tsx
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
```

### Qué se probó

En un proyecto nuevo de Vite, con una pantalla que reúne los componentes de esta guía:

- Compila con TypeScript estricto y no tiene avisos de lint.
- El modo sigue al dispositivo, se puede alternar y se conserva al recargar.
- La revisión automática de accesibilidad (axe, WCAG A y AA) no encontró fallas en ninguno de los dos modos, tampoco con un diálogo abierto.
- A 390 px de ancho no hay desplazamiento horizontal.

## 10. Pendientes

| Tema | Mientras tanto |
|---|---|
| **Nombre de la app** | "Taller", en Newsreader y `brand.accent` |
| **Uso en celular** | El tema se adapta, pero no hay maquetas para celular. Si se va a usar en el taller con el teléfono, conviene diseñar el listado como filas apiladas en lugar de tabla |
| **Dibujos de PC de escritorio y all in one** | Solo existe el de notebook |
