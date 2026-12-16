import { ALTERNAR_FAVORITO } from './favoritosActions';

const estadoInicial = {
  idsFavoritos: []
};

export function favoritosReducer(estado = estadoInicial, accion) {
  switch (accion.type) {
    case ALTERNAR_FAVORITO: {
      const id = accion.payload;
      const yaEsFavorito = estado.idsFavoritos.includes(id);
      return {
        ...estado,
        idsFavoritos: yaEsFavorito
          ? estado.idsFavoritos.filter((idExistente) => idExistente !== id)
          : [...estado.idsFavoritos, id]
      };
    }
    default:
      return estado;
  }
}
