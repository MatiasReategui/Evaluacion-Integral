import { http } from './http.js';
import { validarListaSolicitudes, validarSesion, validarSolicitud } from './validadores.js';


export const authApi = {
  login: (email, password) => http.post('/api/auth/login', { email, password }).then((r) => validarSesion(r.data)),

  me: () => http.get('/api/auth/me').then((r) => (r.data?.usuario === null ? null : validarSesion(r.data))),
  logout: () => http.post('/api/auth/logout').then(() => undefined)
};

export const solicitudesApi = {
  listar: () => http.get('/api/solicitudes').then((r) => validarListaSolicitudes(r.data)),
  crear: (datos) => http.post('/api/solicitudes', datos).then((r) => validarSolicitud(r.data)),
  cambiarEstado: (id, estado) =>
    http.patch(`/api/solicitudes/${id}/estado`, { estado }).then((r) => validarSolicitud(r.data))
};
