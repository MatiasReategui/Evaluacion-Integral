import { Router } from 'express';
import { config } from '../config.js';
import { repo } from '../data/index.js';
import { instantanea } from '../utils/metrics.js';

export const healthRouter = Router();

// Endpoint de monitoreo (público, sin datos sensibles). Render lo usa como "Health Check Path".
healthRouter.get('/health', (_req, res) => {
  const baseOk = repo.estaListo();
  res.status(baseOk ? 200 : 503).json({
    status: baseOk ? 'ok' : 'degradado',
    env: config.env,
    baseDeDatos: { tipo: repo.tipo, conectada: baseOk },
    timestamp: new Date().toISOString(),
    memoriaMB: Math.round(process.memoryUsage().rss / 1024 / 1024),
    ...instantanea()
  });
});
