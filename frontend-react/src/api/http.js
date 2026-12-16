import axios from 'axios';
import { ApiError } from './ApiError.js';

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '',
  timeout: 8000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' }
});

let tokenCsrf = null;

export function fijarTokenCsrf(token) {
  tokenCsrf = token ?? null;
}

let alSesionInvalida = () => {};

export function registrarManejadorSesionInvalida(fn) {
  alSesionInvalida = fn;
}

const CODIGOS_SESION = ['NO_TOKEN', 'TOKEN_INVALIDO', 'TOKEN_EXPIRADO', 'CSRF_INVALIDO'];
const METODOS_SEGUROS = ['get', 'head', 'options'];

http.interceptors.request.use((config) => {
  if (tokenCsrf && !METODOS_SEGUROS.includes((config.method ?? 'get').toLowerCase())) {
    config.headers['X-CSRF-Token'] = tokenCsrf;
  }
  return config;
});

http.interceptors.response.use(
  (respuesta) => respuesta,
  (error) => {
    if (error.code === 'ECONNABORTED') {
      return Promise.reject(new ApiError('El servidor tardó demasiado en responder. Intenta de nuevo.', { codigo: 'TIMEOUT' }));
    }
    if (!error.response) {
      return Promise.reject(new ApiError('No se pudo conectar con el servidor. Verifica que esté en ejecución.', { codigo: 'SIN_CONEXION' }));
    }
    const { status, data } = error.response;
    const codigo = data?.codigo ?? 'ERROR_SERVIDOR';
    const rutaSesion = String(error.config?.url ?? '').includes('/api/auth/'); 
    
    if ((status === 401 || status === 403) && CODIGOS_SESION.includes(codigo) && !rutaSesion) alSesionInvalida(codigo);
    const mensaje =
      status >= 500
        ? 'El servidor tuvo un problema. Intenta más tarde.'
        : status === 429
          ? 'Demasiados intentos. Espera unos minutos e inténtalo de nuevo.'
          : (typeof data?.error === 'string' ? data.error : `Error ${status}`);
    return Promise.reject(new ApiError(mensaje, { status, codigo, detalles: data?.detalles ?? null }));
  }
);
