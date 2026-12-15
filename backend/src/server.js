import { app } from './app.js';
import { config } from './config.js';
import { iniciarDatos, repo } from './data/index.js';
import { logger } from './utils/logger.js';

try {
  await iniciarDatos();
} catch (err) {
  // Mensaje sin la cadena de conexión (contiene la contraseña de la base de datos).
  logger.error('fallo_al_iniciar_base_de_datos', { mensaje: String(err.message).replace(/mongodb(\+srv)?:\/\/\S+/gi, '[uri-oculta]') });
  process.exit(1);
}

const servidor = app.listen(config.port, () => {
  logger.info('servidor_iniciado', { port: config.port, env: config.env, baseDeDatos: repo.tipo });
});

// Cierre ordenado al recibir señales del sistema (Render envía SIGTERM al redesplegar).
for (const senal of ['SIGINT', 'SIGTERM']) {
  process.on(senal, () => {
    logger.info('servidor_deteniendo', { senal });
    servidor.close(async () => {
      await repo.desconectar();
      process.exit(0);
    });
  });
}
