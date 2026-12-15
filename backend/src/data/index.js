import bcrypt from 'bcryptjs';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';
import { crearRepoMemoria } from './memoria.js';
import { crearRepoMongo } from './mongo.js';

export { TIPOS_SOLICITUD, ESTADOS_SOLICITUD } from './constantes.js';

/** Repositorio único de la aplicación: MongoDB Atlas si hay MONGODB_URI; memoria si no (solo desarrollo/pruebas). */
export const repo = config.mongoUri ? crearRepoMongo(config.mongoUri) : crearRepoMemoria();

/** Conecta a la base de datos y asegura el usuario administrador inicial. */
export async function iniciarDatos() {
  await repo.conectar();
  if (repo.tipo === 'memoria') {
    logger.warn('base_de_datos_en_memoria', { aviso: 'Los datos se pierden al reiniciar. Define MONGODB_URI para usar MongoDB.' });
  } else {
    logger.info('base_de_datos_conectada', { tipo: repo.tipo });
  }
  const passwordHash = await bcrypt.hash(config.admin.password, 10);
  await repo.sembrar(
    { nombre: config.admin.nombre, email: config.admin.email, passwordHash, rol: 'admin' },
    config.sembrarDatos
  );
}
