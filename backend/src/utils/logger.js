import { config } from '../config.js';

/**
 * Actividad 4 — Logs estructurados: una línea JSON por evento (fáciles de filtrar y de
 * enviar a un servicio de monitoreo). Nunca se registran contraseñas ni tokens.
 */
const NIVELES = { debug: 10, info: 20, warn: 30, error: 40 };
const SENSIBLES = /pass|token|secret|authorization|cookie|jwt/i;

function limpiar(meta = {}) {
  return Object.fromEntries(
    Object.entries(meta).map(([k, v]) => [k, SENSIBLES.test(k) ? '[REDACTADO]' : v])
  );
}

function escribir(nivel, msg, meta) {
  if (NIVELES[nivel] < (NIVELES[config.logLevel] ?? NIVELES.info)) return;
  const linea = JSON.stringify({ ts: new Date().toISOString(), level: nivel, msg, ...limpiar(meta) });
  (nivel === 'error' ? console.error : console.log)(linea);
}

export const logger = {
  debug: (msg, meta) => escribir('debug', msg, meta),
  info: (msg, meta) => escribir('info', msg, meta),
  warn: (msg, meta) => escribir('warn', msg, meta),
  error: (msg, meta) => escribir('error', msg, meta)
};
