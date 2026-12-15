const NIVELES = { debug: 10, info: 20, warn: 30, error: 40 };
const SENSIBLES = /pass|token|secret|authorization|cookie|jwt/i;

function nivelMinimo() {
  return NIVELES[process.env.LOG_LEVEL] ?? NIVELES.info;
}

function limpiar(meta = {}) {
  return Object.fromEntries(Object.entries(meta).map(([k, v]) => [k, SENSIBLES.test(k) ? '[REDACTADO]' : v]));
}

function escribir(nivel, msg, meta) {
  if (NIVELES[nivel] < nivelMinimo()) return;
  const linea = JSON.stringify({ ts: new Date().toISOString(), level: nivel, msg, ...limpiar(meta) });
  if (nivel === 'error') console.error(linea);
  else if (nivel === 'warn') console.warn(linea);
  else console.info(linea);
}

export const logger = {
  info: (msg, meta) => escribir('info', msg, meta),
  warn: (msg, meta) => escribir('warn', msg, meta),
  error: (msg, meta) => escribir('error', msg, meta)
};
