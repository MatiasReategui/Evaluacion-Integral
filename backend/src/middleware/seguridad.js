import { timingSafeEqual } from 'node:crypto';
import { config } from '../config.js';

const METODOS_SEGUROS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * CSRF, capa 1 — verificación del encabezado Origin.
 * Una petición que cambia datos (POST/PATCH/DELETE) hecha desde otro sitio lleva su propio Origin;
 * si no está en la lista permitida (CORS_ORIGIN) se rechaza aunque el navegador envíe la cookie.
 */
export function verificarOrigen(req, res, next) {
  if (METODOS_SEGUROS.has(req.method)) return next();
  const origen = req.headers.origin;
  if (origen && !config.corsOrigin.includes(origen.replace(/\/$/, ''))) {
    return res.status(403).json({ error: 'Origen no permitido.', codigo: 'ORIGEN_NO_PERMITIDO' });
  }
  next();
}

/**
 * CSRF, capa 2 — token anti-CSRF (patrón "token sincronizador" sin estado en el servidor).
 * Cada sesión lleva un valor aleatorio `csrf` DENTRO del JWT (cookie httpOnly). El servidor se lo
 * entrega a la SPA en el cuerpo JSON de login y /me; la SPA lo reenvía en `X-CSRF-Token`.
 * Un sitio atacante puede provocar que el navegador envíe la cookie, pero no puede leer ese valor
 * (la política CORS le impide leer la respuesta), así que no puede construir el encabezado.
 * Debe ejecutarse DESPUÉS de requiereAuth.
 */
export function exigirCsrf(req, res, next) {
  if (METODOS_SEGUROS.has(req.method)) return next();
  const enviado = Buffer.from(String(req.get('x-csrf-token') ?? ''));
  const esperado = Buffer.from(String(req.usuario?.csrf ?? ''));
  if (esperado.length === 0 || enviado.length !== esperado.length || !timingSafeEqual(enviado, esperado)) {
    return res.status(403).json({ error: 'Token CSRF ausente o inválido.', codigo: 'CSRF_INVALIDO' });
  }
  next();
}

/** Las respuestas de la API contienen datos de sesión: que ningún navegador ni proxy las guarde. */
export function sinCache(_req, res, next) {
  res.set('Cache-Control', 'no-store');
  next();
}

/**
 * Defensa contra inyección de operadores NoSQL ({ "$ne": "" }, { "a.b": 1 }):
 * se rechaza cualquier objeto cuyas claves empiecen por "$" o contengan ".".
 * (Se implementa aquí porque express-mongo-sanitize no es compatible con Express 5.)
 */
export function rechazarOperadoresNoSql(req, res, next) {
  const peligroso = (valor, profundidad = 0) => {
    if (profundidad > 6) return true;
    if (Array.isArray(valor)) return valor.some((v) => peligroso(v, profundidad + 1));
    if (valor && typeof valor === 'object') {
      return Object.entries(valor).some(([k, v]) => k.startsWith('$') || k.includes('.') || peligroso(v, profundidad + 1));
    }
    return false;
  };
  if (peligroso(req.body)) {
    return res.status(400).json({ error: 'La petición contiene claves no permitidas.', codigo: 'DATOS_INVALIDOS' });
  }
  next();
}

/**
 * XSS, capa de entrada: quita etiquetas HTML y caracteres de control del texto que se guardará.
 * (La defensa principal es la salida: React escapa todo lo que renderiza, y la CSP bloquea scripts
 * inyectados; esto evita además almacenar marcado en la base de datos.)
 */
export function limpiarTexto(valor) {
  if (typeof valor !== 'string') return '';
  return valor
    .replace(/<[^>]*>?/g, '') // etiquetas completas o abiertas: "<script>", "<img onerror=...", "</b>"
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '') // controles (se conserva \n y \t)
    .trim();
}
