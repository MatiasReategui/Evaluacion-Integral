import { Router } from 'express';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { randomBytes } from 'node:crypto';
import { rateLimit } from 'express-rate-limit';
import { config } from '../config.js';
import { repo } from '../data/index.js';
import { requiereAuth } from '../middleware/auth.js';
import { exigirCsrf } from '../middleware/seguridad.js';
import { logger } from '../utils/logger.js';

export const authRouter = Router();

const hashFalso = bcrypt.hashSync('no-existe', 10);
const publico = (u) => ({ id: String(u.id), nombre: u.nombre, email: u.email, rol: u.rol });

// Fuerza bruta: máximo N intentos de login por IP en la ventana (solo cuentan los fallidos).
const limitarLogin = rateLimit({
  windowMs: config.limites.ventanaMs,
  limit: config.limites.loginMax,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Demasiados intentos fallidos. Espera unos minutos.', codigo: 'DEMASIADOS_INTENTOS' }
});

const opcionesCookie = () => ({
  httpOnly: true, // JavaScript no puede leerla (defensa ante XSS)
  secure: config.cookie.secure, // solo viaja por HTTPS en producción
  sameSite: config.cookie.sameSite, // no se envía en peticiones originadas en otros sitios (defensa ante CSRF)
  path: '/'
});

authRouter.post('/login', limitarLogin, async (req, res) => {
  const { email, password } = req.body ?? {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password || password.length > 200) {
    return res.status(400).json({ error: 'Email y contraseña son obligatorios.', codigo: 'DATOS_INVALIDOS' });
  }
  const correo = email.trim().toLowerCase();
  const usuario = await repo.usuarios.buscarPorEmail(correo);
  // Se compara siempre contra un hash para que el tiempo de respuesta no revele si el email existe.
  const coincide = await bcrypt.compare(password, usuario?.passwordHash ?? hashFalso);
  if (!usuario || !coincide) {
    logger.warn('login_fallido', { email: correo, ip: req.ip });
    return res.status(401).json({ error: 'Credenciales incorrectas.', codigo: 'CREDENCIALES_INVALIDAS' });
  }
  const csrf = randomBytes(32).toString('hex');
  const token = jwt.sign({ nombre: usuario.nombre, email: usuario.email, rol: usuario.rol, csrf }, config.jwtSecret, {
    subject: String(usuario.id),
    expiresIn: config.jwtExpiresIn,
    algorithm: 'HS256'
  });
  const { exp } = jwt.decode(token);
  res.cookie(config.cookie.nombre, token, { ...opcionesCookie(), maxAge: exp * 1000 - Date.now() });
  logger.info('login_exitoso', { usuarioId: String(usuario.id) });
  // El token de sesión NO se devuelve en el cuerpo: solo el token anti-CSRF y los datos públicos.
  res.json({ usuario: publico({ ...usuario, id: usuario.id }), csrfToken: csrf, expiraEn: exp * 1000 });
});

// Restaura la sesión al recargar la página (la SPA no guarda nada en el navegador).
// Si no hay sesión responde 200 con usuario:null (no 401): consultar "¿hay sesión?" no es un error.
authRouter.get('/me', (req, res) => {
  try {
    const p = jwt.verify(req.cookies?.[config.cookie.nombre] ?? '', config.jwtSecret, { algorithms: ['HS256'] });
    res.json({ usuario: publico({ id: p.sub, nombre: p.nombre, email: p.email, rol: p.rol }), csrfToken: p.csrf, expiraEn: p.exp * 1000 });
  } catch {
    res.json({ usuario: null });
  }
});

authRouter.post('/logout', requiereAuth, exigirCsrf, (_req, res) => {
  res.clearCookie(config.cookie.nombre, opcionesCookie());
  res.status(204).end();
});
