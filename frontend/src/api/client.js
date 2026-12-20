import axios from 'axios';

export const TOKEN_KEY = 'aula_token';

/**
 * Cliente HTTP de la API.
 *  - Añade el token JWT a cada petición.
 *  - Convierte las respuestas de error del backend ({ error: { message, details } })
 *    en un ApiError con mensaje legible y errores por campo (para los formularios).
 *  - Si el backend responde 401 a una petición autenticada, avisa para cerrar la sesión.
 */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
  timeout: 30000,
});

export class ApiError extends Error {
  constructor(message, status, details = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    // { email: 'Email inválido', password: '...' }
    this.fieldErrors = Object.fromEntries(details.map((d) => [d.field, d.message]));
  }
}

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const body = error.response?.data?.error;

    let message = body?.message;
    if (!message) {
      if (error.code === 'ECONNABORTED') message = 'El servidor tardó demasiado en responder';
      else if (!error.response) message = 'No se pudo conectar con el servidor';
      else message = 'Ocurrió un error inesperado';
    }

    // 401 en una petición que llevaba token = sesión caducada o inválida
    if (status === 401 && error.config?.headers?.Authorization) onUnauthorized();

    return Promise.reject(new ApiError(message, status, body?.details));
  }
);

// Devuelve directamente el campo "data" de las respuestas del backend
export const data = (promise) => promise.then((res) => res.data.data);
