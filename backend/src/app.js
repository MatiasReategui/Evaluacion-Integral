import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { rateLimit } from 'express-rate-limit';
import { config } from './config.js';
import { requestLogger } from './middleware/requestLogger.js';
import { errorHandler, noEncontrado } from './middleware/errorHandler.js';
import { rechazarOperadoresNoSql, sinCache, verificarOrigen } from './middleware/seguridad.js';
import { healthRouter } from './routes/health.js';
import { authRouter } from './routes/auth.js';
import { solicitudesRouter } from './routes/solicitudes.js';

export const app = express();

app.disable('x-powered-by');
app.set('trust proxy', config.trustProxy); // detrás del balanceador de Render (HTTPS) → IP y protocolo reales

// Helmet: cabeceras HTTP de seguridad. Esta API solo devuelve JSON, así que la CSP es la más estricta posible.
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: false, // solo las directivas de abajo: nada de valores por defecto más permisivos
      directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"], baseUri: ["'none'"], formAction: ["'none'"] }
    },
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'no-referrer' },
    strictTransportSecurity: { maxAge: 63072000, includeSubDomains: true, preload: false } // HSTS: 2 años
  })
);

app.use(cors({ origin: config.corsOrigin, credentials: true })); // credentials: el navegador puede enviar la cookie
app.use(requestLogger);
app.use(
  rateLimit({
    windowMs: config.limites.ventanaMs,
    limit: config.limites.generalMax,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: (req) => req.path === '/health',
    message: { error: 'Demasiadas peticiones. Intenta más tarde.', codigo: 'DEMASIADAS_PETICIONES' }
  })
);
app.use(express.json({ limit: '50kb' }));
app.use(cookieParser());

app.use(healthRouter);
app.use('/api', sinCache, verificarOrigen, rechazarOperadoresNoSql);
app.use('/api/auth', authRouter);
app.use('/api/solicitudes', solicitudesRouter);

app.use(noEncontrado);
app.use(errorHandler);
