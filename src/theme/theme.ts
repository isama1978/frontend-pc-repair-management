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
          // MUI quita el alto mínimo desde este ancho, pero una tablet también es táctil.
          [theme.breakpoints.up('sm')]: { minHeight: 44 },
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
