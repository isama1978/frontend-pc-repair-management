/** Nombre provisorio. También figura en `index.html`. */
export const APP_NAME = 'P.C.R.M';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

/** La demo se suspende sin uso: el primer pedido puede demorar cerca de un minuto. */
export const API_TIMEOUT_MS = 90_000;
