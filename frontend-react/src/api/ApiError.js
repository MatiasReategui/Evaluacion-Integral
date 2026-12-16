export class ApiError extends Error {
  constructor(mensaje, { status = 0, codigo = 'DESCONOCIDO', detalles = null } = {}) {
    super(mensaje);
    this.name = 'ApiError';
    this.status = status;
    this.codigo = codigo;
    this.detalles = detalles;
  }
}
