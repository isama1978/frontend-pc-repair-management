import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

const LANGUAGES = ['es', 'en'] as const;

export type SupportedLanguages = (typeof LANGUAGES)[number];

interface UIState {
  language: SupportedLanguages;
}

// Idioma elegido antes, el del navegador o 'es' si ninguno está soportado
const getInitialLanguage = (): SupportedLanguages => {
  const candidates = [localStorage.getItem('lang'), navigator.language.split('-')[0]];
  for (const candidate of candidates) {
    const supported = LANGUAGES.find((language) => language === candidate);
    if (supported) return supported;
  }
  return 'es';
};

const uiSlice = createSlice({
  name: 'ui',
  initialState: (): UIState => ({
    language: getInitialLanguage(),
  }),
  reducers: {
    setLanguage: (state, action: PayloadAction<SupportedLanguages>) => {
      state.language = action.payload;
      localStorage.setItem('lang', action.payload);
    },
  },
});

export const { setLanguage } = uiSlice.actions;
export default uiSlice.reducer;
