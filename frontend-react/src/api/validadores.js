import { ApiError } from './ApiError.js';


export const ESTADOS = ['Pendiente', 'En revisión', 'Aprobada', 'Rechazada'];

const invalida = (que) =>
  new ApiError(`El servidor devolvió datos con un formato inesperado (${que}).`, { codigo: 'RESPUESTA_INVALIDA' });

const esTexto = (v) => typeof v === 'string' && v.length > 0;

export function validarSolicitud(s) {
  if (!s || typeof s !== 'object') throw invalida('solicitud vacía');
  if (typeof s.id !== 'string' || !/^[a-f0-9]{24}$/i.test(s.id)) throw invalida('id');
  for (const campo of ['titulo', 'tipo', 'estudianteNombre', 'descripcion']) {
    if (!esTexto(s[campo])) throw invalida(campo);
  }
  if (!ESTADOS.includes(s.estado)) throw invalida('estado');
  if (Number.isNaN(Date.parse(s.fechaRegistro))) throw invalida('fechaRegistro');
  return s;
}

export function validarListaSolicitudes(lista) {
  if (!Array.isArray(lista)) throw invalida('se esperaba una lista');
  return lista.map(validarSolicitud);
}


export function validarSesion(datos) {
  const u = datos?.usuario;
  if (
    !u || !esTexto(u.id) || !esTexto(u.nombre) || !esTexto(u.email) || !['admin', 'estudiante'].includes(u.rol) ||
    typeof datos.csrfToken !== 'string' || datos.csrfToken.length < 32 ||
    !Number.isFinite(datos.expiraEn)
  ) {
    throw invalida('sesión');
  }
  return {
    usuario: { id: u.id, nombre: u.nombre, email: u.email, rol: u.rol },
    csrfToken: datos.csrfToken,
    expiraEn: datos.expiraEn
  };
}
