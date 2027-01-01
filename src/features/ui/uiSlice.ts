import { createSlice, isAnyOf, nanoid } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import { logout, sessionExpired } from '../auth/slice/authSlice';

const LANGUAGES = ['es', 'en'] as const;

export type SupportedLanguages = (typeof LANGUAGES)[number];

interface UIState {
  language: SupportedLanguages;
  /** Aviso breve a la vista. */
  notice: { id: string; message: string } | null;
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
    notice: null,
  }),
  reducers: {
    setLanguage: (state, action: PayloadAction<SupportedLanguages>) => {
      state.language = action.payload;
      localStorage.setItem('lang', action.payload);
    },
    noticeShown: {
      reducer: (state, action: PayloadAction<{ id: string; message: string }>) => {
        state.notice = action.payload;
      },
      prepare: (message: string) => ({ payload: { id: nanoid(), message } }),
    },
    noticeClosed: (state) => {
      state.notice = null;
    },
  },
  // La próxima persona no debe ver un aviso de la anterior.
  extraReducers: (builder) => {
    builder.addMatcher(isAnyOf(logout, sessionExpired), (state) => {
      state.notice = null;
    });
  },
});

export const { setLanguage, noticeShown, noticeClosed } = uiSlice.actions;
export default uiSlice.reducer;
