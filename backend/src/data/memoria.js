import { randomBytes } from 'node:crypto';
import { SOLICITUDES_INICIALES } from './constantes.js';

/**
 * Repositorio en memoria: se usa solo en desarrollo y pruebas cuando NO hay MONGODB_URI.
 * Expone exactamente la misma interfaz que el repositorio de MongoDB (data/mongo.js).
 */
const nuevoId = () => randomBytes(12).toString('hex'); // mismo formato que un ObjectId de MongoDB

export function crearRepoMemoria() {
  const usuarios = [];
  const solicitudes = [];

  return {
    tipo: 'memoria',
    async conectar() {},
    async desconectar() {},
    estaListo: () => true,

    async sembrar(admin, sembrarSolicitudes) {
      await this.usuarios.guardar(admin);
      if (sembrarSolicitudes && solicitudes.length === 0) {
        for (const s of SOLICITUDES_INICIALES) await this.solicitudes.crear(s);
      }
    },

    usuarios: {
      async buscarPorEmail(email) {
        return usuarios.find((u) => u.email === email) ?? null;
      },
      /** Crea o actualiza por email (la contraseña llega ya hasheada). */
      async guardar({ nombre, email, passwordHash, rol }) {
        const existente = usuarios.find((u) => u.email === email);
        if (existente) return Object.assign(existente, { nombre, passwordHash, rol });
        const nuevo = { id: nuevoId(), nombre, email, passwordHash, rol };
        usuarios.push(nuevo);
        return nuevo;
      }
    },

    solicitudes: {
      async listar(estado) {
        const lista = estado ? solicitudes.filter((s) => s.estado === estado) : solicitudes;
        return [...lista].sort((a, b) => b.fechaRegistro.localeCompare(a.fechaRegistro));
      },
      async obtener(id) {
        return solicitudes.find((s) => s.id === id) ?? null;
      },
      async crear(datos) {
        const nueva = { id: nuevoId(), fechaRegistro: new Date().toISOString(), estado: 'Pendiente', ...datos };
        solicitudes.push(nueva);
        return nueva;
      },
      async cambiarEstado(id, estado) {
        const s = solicitudes.find((x) => x.id === id);
        if (!s) return null;
        s.estado = estado;
        return s;
      }
    }
  };
}
