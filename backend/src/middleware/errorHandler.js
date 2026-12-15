import { logger } from '../utils/logger.js';

export function noEncontrado(req, res) {
  res.status(404).json({ error: `Ruta no encontrada: ${req.method} ${req.path}`, codigo: 'NO_ENCONTRADO' });
}

// Manejador global: nunca filtra el detalle interno al cliente.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la petición no es JSON válido.', codigo: 'JSON_INVALIDO' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'El cuerpo de la petición es demasiado grande.', codigo: 'CUERPO_DEMASIADO_GRANDE' });
  }
  logger.error('error_no_controlado', { path: req.path, mensaje: err.message });
  res.status(500).json({ error: 'Error interno del servidor.', codigo: 'ERROR_INTERNO' });
}
