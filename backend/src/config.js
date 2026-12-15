import 'dotenv/config';

/**
 * Configuración centralizada a partir de variables de entorno.
 * Falla rápido: si falta algo obligatorio el servidor NO arranca, en vez de
 * iniciar con un secreto débil, sin base de datos o con una cookie insegura.
 */
function requerida(nombre) {
  const valor = process.env[nombre];
  if (!valor || !valor.trim()) {
    throw new Error(`Falta la variable de entorno obligatoria ${nombre}. Revisa .env.example.`);
  }
  return valor.trim();
}

const entorno = process.env.NODE_ENV ?? 'development';
const produccion = entorno === 'production';

const jwtSecret = requerida('JWT_SECRET');
if (jwtSecret.length < 32) {
  throw new Error('JWT_SECRET debe tener al menos 32 caracteres.');
}

// MongoDB: obligatorio en producción. En desarrollo/pruebas, si no se define, se usa memoria.
const mongoUri = process.env.MONGODB_URI?.trim() || null;
if (produccion && !mongoUri) {
  throw new Error('En producción es obligatoria MONGODB_URI (cadena de conexión de MongoDB Atlas).');
}

const sameSite = (process.env.COOKIE_SAMESITE ?? 'lax').toLowerCase();
if (!['lax', 'strict', 'none'].includes(sameSite)) {
  throw new Error('COOKIE_SAMESITE debe ser lax, strict o none.');
}
if (sameSite === 'none' && !produccion) {
  throw new Error('COOKIE_SAMESITE=none exige HTTPS (Secure); úsalo solo con NODE_ENV=production.');
}

const entero = (nombre, porDefecto) => {
  const n = Number(process.env[nombre] ?? porDefecto);
  return Number.isInteger(n) && n > 0 ? n : porDefecto;
};

export const config = {
  env: entorno,
  produccion,
  port: Number(process.env.PORT ?? 4000),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1h',
  mongoUri,
  // Orígenes del frontend permitidos (CORS y verificación del encabezado Origin).
  corsOrigin: (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean),
  // Render termina el HTTPS en su balanceador: hay que confiar en 1 proxy para ver la IP y el protocolo reales.
  trustProxy: entero('TRUST_PROXY', produccion ? 1 : 0) || false,
  cookie: {
    // El prefijo __Host- obliga al navegador a exigir Secure, Path=/ y sin Domain (cookie atada al host).
    nombre: produccion ? '__Host-sid' : 'sid',
    secure: produccion,
    sameSite
  },
  limites: {
    ventanaMs: 15 * 60 * 1000,
    generalMax: entero('RATE_LIMIT_MAX', 300),
    loginMax: entero('LOGIN_RATE_LIMIT_MAX', 10)
  },
  logLevel: process.env.LOG_LEVEL ?? 'info',
  // Usuario administrador inicial (se crea o actualiza al arrancar). Los valores vienen del entorno.
  admin: {
    nombre: process.env.DEMO_USER_NAME ?? 'Usuario Demo',
    email: requerida('DEMO_USER_EMAIL').toLowerCase(),
    password: requerida('DEMO_USER_PASSWORD')
  },
  sembrarDatos: process.env.SEED_DATA !== 'false'
};
