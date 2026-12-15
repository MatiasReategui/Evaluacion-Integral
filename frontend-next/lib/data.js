export const TRAMITES = [
  { slug: 'constancia-de-estudios', nombre: 'Constancia de estudios', plazo: '2 días hábiles', resumen: 'Documento que acredita tu matrícula vigente.', requisitos: ['Estar matriculado en el periodo vigente', 'No tener deudas pendientes', 'Presentar tu DNI al recoger el documento'] },
  { slug: 'rectificacion-de-nota', nombre: 'Rectificación de nota', plazo: '5 días hábiles', resumen: 'Corrección de una nota registrada con error.', requisitos: ['Presentar la solicitud dentro de los 7 días de publicada la nota', 'Adjuntar evidencia de la evaluación', 'Indicar curso, sección y docente'] },
  { slug: 'traslado-interno', nombre: 'Traslado interno', plazo: '7 días hábiles', resumen: 'Cambio de sede o de turno dentro de la institución.', requisitos: ['Haber aprobado al menos un periodo', 'Justificar el motivo del traslado', 'Disponibilidad de vacante en la sede destino'] },
  { slug: 'retiro-de-curso', nombre: 'Retiro de curso', plazo: '3 días hábiles', resumen: 'Retiro formal de un curso antes de la fecha límite.', requisitos: ['Solicitar antes de la fecha límite del calendario académico', 'No haber rendido más del 50 % de las evaluaciones', 'Explicar el motivo del retiro'] },
  { slug: 'convalidacion', nombre: 'Convalidación', plazo: '10 días hábiles', resumen: 'Reconocimiento de cursos llevados en otra institución.', requisitos: ['Presentar sílabo y certificado de notas', 'Coincidencia mínima de contenidos con el curso', 'Haber aprobado el curso con nota mínima'] }
];

export const obtenerTramites = () => TRAMITES;
export const obtenerTramitePorSlug = (slug) => TRAMITES.find((t) => t.slug === slug);


export const ESTADOS = ['Pendiente', 'En revisión', 'Aprobada', 'Rechazada'];

const SOLICITUDES = [
  { id: 1, titulo: 'Constancia de matrícula 2026-II', tipo: 'Constancia de estudios', estudianteNombre: 'Valeria Campos', descripcion: 'Solicito constancia de matrícula vigente para trámite de media beca.', fechaRegistro: '2026-10-05T10:00:00.000Z', estado: 'Aprobada' },
  { id: 2, titulo: 'Rectificación de nota - Base de Datos II', tipo: 'Rectificación de nota', estudianteNombre: 'Jorge Huamán', descripcion: 'La nota del examen final no coincide con la publicada por el docente.', fechaRegistro: '2026-10-08T15:30:00.000Z', estado: 'En revisión' },
  { id: 3, titulo: 'Traslado de sede Lima Centro a San Isidro', tipo: 'Traslado interno', estudianteNombre: 'Daniela Ortiz', descripcion: 'Solicito traslado por motivos laborales desde el próximo periodo.', fechaRegistro: '2026-10-12T09:15:00.000Z', estado: 'Pendiente' },
  { id: 4, titulo: 'Retiro del curso Programación Web II', tipo: 'Retiro de curso', estudianteNombre: 'Renzo Salazar', descripcion: 'Solicito retiro justificado por incompatibilidad de horario laboral.', fechaRegistro: '2026-10-15T18:45:00.000Z', estado: 'Rechazada' },
  { id: 5, titulo: 'Convalidación de curso de Estadística', tipo: 'Convalidación', estudianteNombre: 'Camila Reyes', descripcion: 'Solicito convalidar el curso llevado en universidad de origen.', fechaRegistro: '2026-10-20T12:00:00.000Z', estado: 'Pendiente' }
];

export async function obtenerSolicitudes({ estado } = {}) {
  return estado ? SOLICITUDES.filter((s) => s.estado === estado) : [...SOLICITUDES];
}
export async function obtenerSolicitudPorId(id) {
  return SOLICITUDES.find((s) => s.id === Number(id));
}

export const formatearFecha = (iso) =>
  new Date(iso).toLocaleString('es-PE', { timeZone: 'America/Lima', dateStyle: 'medium', timeStyle: 'medium' });
