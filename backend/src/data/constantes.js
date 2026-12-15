export const TIPOS_SOLICITUD = [
  'Constancia de estudios',
  'Rectificación de nota',
  'Traslado interno',
  'Retiro de curso',
  'Convalidación'
];
export const ESTADOS_SOLICITUD = ['Pendiente', 'En revisión', 'Aprobada', 'Rechazada'];
export const ROLES = ['admin', 'estudiante'];

// Datos iniciales (solo se insertan si la colección está vacía).
export const SOLICITUDES_INICIALES = [
  { titulo: 'Constancia de matrícula 2026-II', tipo: 'Constancia de estudios', estudianteNombre: 'Valeria Campos', descripcion: 'Solicito constancia de matrícula vigente para trámite de media beca.', fechaRegistro: '2026-10-05T10:00:00.000Z', estado: 'Aprobada' },
  { titulo: 'Rectificación de nota - Base de Datos II', tipo: 'Rectificación de nota', estudianteNombre: 'Jorge Huamán', descripcion: 'La nota del examen final no coincide con la publicada por el docente.', fechaRegistro: '2026-10-08T15:30:00.000Z', estado: 'En revisión' },
  { titulo: 'Traslado de sede Lima Centro a San Isidro', tipo: 'Traslado interno', estudianteNombre: 'Daniela Ortiz', descripcion: 'Solicito traslado por motivos laborales desde el próximo periodo.', fechaRegistro: '2026-10-12T09:15:00.000Z', estado: 'Pendiente' },
  { titulo: 'Retiro del curso Programación Web II', tipo: 'Retiro de curso', estudianteNombre: 'Renzo Salazar', descripcion: 'Solicito retiro justificado por incompatibilidad de horario laboral.', fechaRegistro: '2026-10-15T18:45:00.000Z', estado: 'Rechazada' },
  { titulo: 'Convalidación de curso de Estadística', tipo: 'Convalidación', estudianteNombre: 'Camila Reyes', descripcion: 'Solicito convalidar el curso llevado en universidad de origen.', fechaRegistro: '2026-10-20T12:00:00.000Z', estado: 'Pendiente' }
];
