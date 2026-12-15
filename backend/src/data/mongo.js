import mongoose from 'mongoose';
import { ESTADOS_SOLICITUD, ROLES, SOLICITUDES_INICIALES, TIPOS_SOLICITUD } from './constantes.js';

/**
 * Repositorio de MongoDB Atlas (Mongoose). Misma interfaz que data/memoria.js.
 * Seguridad aplicada aquí:
 *  - `strict` + tipos del esquema: los campos desconocidos se descartan.
 *  - Todos los valores que llegan del cliente se validan como string/enum ANTES de consultar,
 *    por lo que un objeto como { "$ne": "" } nunca llega a una consulta (inyección NoSQL).
 */
const aJson = {
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = String(ret._id);
    delete ret._id;
    if (ret.fechaRegistro instanceof Date) ret.fechaRegistro = ret.fechaRegistro.toISOString();
    return ret;
  }
};

export const esquemaUsuario = new mongoose.Schema(
  {
    nombre: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 120 },
    passwordHash: { type: String, required: true },
    rol: { type: String, enum: ROLES, default: 'estudiante' }
  },
  { toJSON: aJson, toObject: aJson }
);

export const esquemaSolicitud = new mongoose.Schema(
  {
    titulo: { type: String, required: true, trim: true, minlength: 5, maxlength: 120 },
    tipo: { type: String, required: true, enum: TIPOS_SOLICITUD },
    estudianteNombre: { type: String, required: true, trim: true, minlength: 3, maxlength: 80 },
    descripcion: { type: String, required: true, trim: true, minlength: 15, maxlength: 1000 },
    estado: { type: String, enum: ESTADOS_SOLICITUD, default: 'Pendiente', index: true },
    fechaRegistro: { type: Date, default: Date.now, index: true }
  },
  { toJSON: aJson, toObject: aJson }
);

const Usuario = mongoose.models.Usuario ?? mongoose.model('Usuario', esquemaUsuario);
const Solicitud = mongoose.models.Solicitud ?? mongoose.model('Solicitud', esquemaSolicitud);
export const modelos = { Usuario, Solicitud };

const plano = (doc) => (doc ? doc.toJSON() : null);
const idValido = (id) => typeof id === 'string' && mongoose.isValidObjectId(id) && /^[a-f0-9]{24}$/i.test(id);

export function crearRepoMongo(uri) {
  return {
    tipo: 'mongodb',

    async conectar() {
      mongoose.set('strictQuery', true);
      // Tiempo de espera corto: si Atlas no responde (IP no permitida, URI mala) el arranque falla con un error claro.
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    },
    async desconectar() {
      await mongoose.disconnect();
    },
    estaListo: () => mongoose.connection.readyState === 1,

    async sembrar(admin, sembrarSolicitudes) {
      await this.usuarios.guardar(admin);
      if (sembrarSolicitudes && (await Solicitud.estimatedDocumentCount()) === 0) {
        await Solicitud.insertMany(SOLICITUDES_INICIALES);
      }
    },

    usuarios: {
      async buscarPorEmail(email) {
        if (typeof email !== 'string') return null;
        const u = await Usuario.findOne({ email }).lean();
        return u ? { id: String(u._id), nombre: u.nombre, email: u.email, passwordHash: u.passwordHash, rol: u.rol } : null;
      },
      async guardar({ nombre, email, passwordHash, rol }) {
        const u = await Usuario.findOneAndUpdate(
          { email },
          { $set: { nombre, passwordHash, rol } },
          { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
        );
        return { id: String(u._id), nombre: u.nombre, email: u.email, passwordHash: u.passwordHash, rol: u.rol };
      }
    },

    solicitudes: {
      async listar(estado) {
        const filtro = typeof estado === 'string' ? { estado } : {};
        return (await Solicitud.find(filtro).sort({ fechaRegistro: -1 })).map(plano);
      },
      async obtener(id) {
        if (!idValido(id)) return null;
        return plano(await Solicitud.findById(id));
      },
      async crear(datos) {
        return plano(await Solicitud.create(datos));
      },
      async cambiarEstado(id, estado) {
        if (!idValido(id) || !ESTADOS_SOLICITUD.includes(estado)) return null;
        return plano(await Solicitud.findByIdAndUpdate(id, { $set: { estado } }, { returnDocument: 'after', runValidators: true }));
      }
    }
  };
}
