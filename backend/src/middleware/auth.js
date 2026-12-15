import jwt from 'jsonwebtoken';
import { config } from '../config.js';

/**
 * Exige una sesión válida: JWT en una cookie httpOnly.
 * La cookie no es legible desde JavaScript (mitiga el robo de sesión por XSS) y el navegador solo la
 * envía por HTTPS en producción. Se verifica firma, expiración y se fija el algoritmo (HS256).
 */
export function requiereAuth(req, res, next) {
  const token = req.cookies?.[config.cookie.nombre];
  if (!token) {
    return res.status(401).json({ error: 'Debes iniciar sesión.', codigo: 'NO_TOKEN' });
  }
  try {
    const p = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    req.usuario = { id: p.sub, nombre: p.nombre, email: p.email, rol: p.rol, csrf: p.csrf, exp: p.exp };
    next();
  } catch (err) {
    const expirado = err.name === 'TokenExpiredError';
    return res.status(401).json({
      error: expirado ? 'La sesión expiró. Inicia sesión nuevamente.' : 'Sesión inválida.',
      codigo: expirado ? 'TOKEN_EXPIRADO' : 'TOKEN_INVALIDO'
    });
  }
}

/** Autorización por rol (se usa después de requiereAuth). */
export const requiereRol = (...roles) => (req, res, next) => {
  if (!roles.includes(req.usuario?.rol)) {
    return res.status(403).json({ error: 'No tienes permisos para esta acción.', codigo: 'SIN_PERMISO' });
  }
  next();
};
