import {
  combineReducers,
  configureStore,
  createListenerMiddleware,
  isAnyOf,
} from '@reduxjs/toolkit';
import authReducer, {
  logout,
  sessionExpired,
  sessionStarted,
} from '../features/auth/slice/authSlice';
import { clearSession, saveSession } from '../features/auth/sessionStorage';
import uiReducer from '../features/ui/uiSlice';
import { baseApi } from '../services/baseApi';

const rootReducer = combineReducers({
  auth: authReducer,
  ui: uiReducer,
  [baseApi.reducerPath]: baseApi.reducer,
});

/** Crea un store independiente. Los tests usan uno por caso. */
export function setupStore() {
  const sessionListener = createListenerMiddleware();

  sessionListener.startListening({
    actionCreator: sessionStarted,
    effect: ({ payload }, { dispatch, getOriginalState }) => {
      const previousUser = (getOriginalState() as RootState).auth.user;
      saveSession(payload);
      // Otra cuenta ingresó desde otra pestaña, sin que esta pasara por la salida.
      if (previousUser && previousUser.id !== payload.user.id) {
        dispatch(baseApi.util.resetApiState());
      }
    },
  });
  sessionListener.startListening({
    matcher: isAnyOf(logout, sessionExpired),
    effect: (_action, { dispatch }) => {
      clearSession();
      // La próxima persona no debe ver los datos de la anterior.
      dispatch(baseApi.util.resetApiState());
    },
  });

  return configureStore({
    reducer: rootReducer,
    middleware: (getDefault) =>
      getDefault().prepend(sessionListener.middleware).concat(baseApi.middleware),
  });
}

export const store = setupStore();

export type AppStore = ReturnType<typeof setupStore>;
export type RootState = ReturnType<typeof rootReducer>;
export type AppDispatch = AppStore['dispatch'];
