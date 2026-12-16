export const ALTERNAR_FAVORITO = 'ALTERNAR_FAVORITO';

export function alternarFavorito(idSolicitud) {
  return {
    type: ALTERNAR_FAVORITO,
    payload: idSolicitud
  };
}
