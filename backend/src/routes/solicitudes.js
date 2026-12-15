import { Router } from 'express';
import { requiereAuth, requiereRol } from '../middleware/auth.js';
import { exigirCsrf, limpiarTexto } from '../middleware/seguridad.js';
import { repo, TIPOS_SOLICITUD, ESTADOS_SOLICITUD } from '../data/index.js';

export const solicitudesRouter = Router();
solicitudesRouter.use(requiereAuth); // todo este router exige sesión
solicitudesRouter.use(exigirCsrf); // y, para métodos que modifican datos, token anti-CSRF

function validarNueva(body = {}) {
  const errores = {};
  const datos = {
    estudianteNombre: limpiarTexto(body.estudianteNombre),
    tipo: typeof body.tipo === 'string' ? body.tipo.trim() : '',
    titulo: limpiarTexto(body.titulo),
    descripcion: limpiarTexto(body.descripcion)
  };
  if (datos.estudianteNombre.length < 3 || datos.estudianteNombre.length > 80) errores.estudianteNombre = 'Entre 3 y 80 caracteres.';
  if (!TIPOS_SOLICITUD.includes(datos.tipo)) errores.tipo = 'Tipo de solicitud no válido.';
  if (datos.titulo.length < 5 || datos.titulo.length > 120) errores.titulo = 'Entre 5 y 120 caracteres.';
  if (datos.descripcion.length < 15 || datos.descripcion.length > 1000) errores.descripcion = 'Entre 15 y 1000 caracteres.';
  return { datos, errores };
}

const idDe = (req) => (/^[a-f0-9]{24}$/i.test(req.params.id) ? req.params.id : null);

solicitudesRouter.get('/', async (req, res) => {
  const { estado } = req.query;
  if (estado !== undefined && !ESTADOS_SOLICITUD.includes(estado)) {
    return res.status(400).json({ error: 'Estado no válido.', codigo: 'DATOS_INVALIDOS' });
  }
  res.json(await repo.solicitudes.listar(estado));
});

solicitudesRouter.get('/:id', async (req, res) => {
  const id = idDe(req);
  const solicitud = id && (await repo.solicitudes.obtener(id));
  if (!solicitud) return res.status(404).json({ error: 'Solicitud no encontrada.', codigo: 'NO_ENCONTRADO' });
  res.json(solicitud);
});

solicitudesRouter.post('/', async (req, res) => {
  const { datos, errores } = validarNueva(req.body);
  if (Object.keys(errores).length) {
    return res.status(400).json({ error: 'Datos inválidos.', codigo: 'DATOS_INVALIDOS', detalles: errores });
  }
  res.status(201).json(await repo.solicitudes.crear(datos));
});

// Autorización: solo el rol "admin" puede resolver (cambiar el estado de) una solicitud.
solicitudesRouter.patch('/:id/estado', requiereRol('admin'), async (req, res) => {
  const id = idDe(req);
  const { estado } = req.body ?? {};
  if (typeof estado !== 'string' || !ESTADOS_SOLICITUD.includes(estado)) {
    return res.status(400).json({ error: 'Estado no válido.', codigo: 'DATOS_INVALIDOS' });
  }
  const actualizada = id && (await repo.solicitudes.cambiarEstado(id, estado));
  if (!actualizada) return res.status(404).json({ error: 'Solicitud no encontrada.', codigo: 'NO_ENCONTRADO' });
  res.json(actualizada);
});
