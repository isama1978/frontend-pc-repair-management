import axios from 'axios';
import { API_BASE_URL, API_TIMEOUT_MS } from '../config/environment';

/** El token y el idioma los agrega `baseApi`, que conoce el estado de la app. */
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: API_TIMEOUT_MS,
});
