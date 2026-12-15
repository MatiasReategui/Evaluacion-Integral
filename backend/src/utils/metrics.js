// Métricas mínimas en memoria para monitoreo básico (Actividad 4).
const inicio = Date.now();
const contadores = { total: 0, '2xx': 0, '3xx': 0, '4xx': 0, '5xx': 0 };
let sumaMs = 0;

export function registrar(status, ms) {
  contadores.total += 1;
  contadores[`${Math.floor(status / 100)}xx`] = (contadores[`${Math.floor(status / 100)}xx`] ?? 0) + 1;
  sumaMs += ms;
}

export function instantanea() {
  return {
    uptimeSegundos: Math.round((Date.now() - inicio) / 1000),
    peticiones: { ...contadores },
    latenciaPromedioMs: contadores.total ? Math.round((sumaMs / contadores.total) * 10) / 10 : 0
  };
}
