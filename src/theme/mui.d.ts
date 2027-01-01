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

declare module '@mui/material/styles' {
  interface Palette {
    brand: BrandPalette;
  }
  interface PaletteOptions {
    brand?: BrandPalette;
  }
  interface TypographyVariants {
    folio: CSSProperties;
    folioLarge: CSSProperties;
    amount: CSSProperties;
    lead: CSSProperties;
  }
  interface TypographyVariantsOptions {
    folio?: CSSProperties;
    folioLarge?: CSSProperties;
    amount?: CSSProperties;
    lead?: CSSProperties;
  }
}

declare module '@mui/material/Typography' {
  interface TypographyPropsVariantOverrides {
    folio: true;
    folioLarge: true;
    amount: true;
    lead: true;
  }
}
