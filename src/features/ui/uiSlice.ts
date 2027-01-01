import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

const LANGUAGES = ['es', 'en'] as const;

export type SupportedLanguages = (typeof LANGUAGES)[number];
export type ThemeMode = 'light' | 'dark';

interface UIState {
  language: SupportedLanguages;
  mode: ThemeMode;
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

const getInitialThemeMode = (): ThemeMode => {
  const localMode = localStorage.getItem('themeMode') as ThemeMode;
  return localMode === 'dark' ? 'dark' : 'light';
};

const uiSlice = createSlice({
  name: 'ui',
  initialState: (): UIState => ({
    language: getInitialLanguage(),
    mode: getInitialThemeMode(),
  }),
  reducers: {
    setLanguage: (state, action: PayloadAction<SupportedLanguages>) => {
      state.language = action.payload;
      localStorage.setItem('lang', action.payload);
    },
    toggleThemeMode: (state) => {
      state.mode = state.mode === 'light' ? 'dark' : 'light';
      localStorage.setItem('themeMode', state.mode);
    },
  },
});

export const { setLanguage, toggleThemeMode } = uiSlice.actions;
export default uiSlice.reducer;
