import { logger } from '../utils/logger.js';
import { registrar } from '../utils/metrics.js';

// Registra cada petición (método, ruta sin query, estado y duración) y alimenta las métricas.
export function requestLogger(req, res, next) {
  // originalUrl conserva la ruta completa (req.path es relativo al router montado); se descarta la query.
  const ruta = req.originalUrl.split('?')[0];
  const t0 = process.hrtime.bigint();
  res.on('finish', () => {
    const ms = Number(process.hrtime.bigint() - t0) / 1e6;
    registrar(res.statusCode, ms);
    const nivel = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';
    logger[nivel]('http_request', {
      method: req.method,
      path: ruta,
      status: res.statusCode,
      ms: Math.round(ms * 10) / 10
    });
  });
  next();
}
