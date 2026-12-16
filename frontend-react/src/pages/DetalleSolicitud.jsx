import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useSolicitudes } from '../context/SolicitudesContext.jsx';
import { useAuth } from '../auth/AuthContext.jsx';
import { ESTADOS_SOLICITUD } from '../data/catalogos.js';
import { alternarFavorito } from '../redux/favoritosActions.js';

export default function DetalleSolicitud() {
  const { id } = useParams();
  const { obtenerPorId, cambiarEstado, cargando, error } = useSolicitudes();
  const { esAdmin } = useAuth();
  const dispatch = useDispatch();
  const esFavorito = useSelector((estado) => estado.idsFavoritos.includes(id));
  const [errorEstado, setErrorEstado] = useState('');

  const solicitud = obtenerPorId(id);
  const volver = <Link to="/solicitudes" className="volver">&larr; Volver al listado</Link>;

  if (cargando) return <section className="pagina-detalle">{volver}<p>Cargando…</p></section>;
  if (error) return <section className="pagina-detalle">{volver}<p className="mensaje-error" role="alert">{error}</p></section>;
  if (!solicitud) {
    return (
      <section className="pagina-detalle">
        {volver}
        <p className="mensaje-error">No se encontró la solicitud solicitada.</p>
      </section>
    );
  }

  const alCambiarEstado = async (nuevoEstado) => {
    setErrorEstado('');
    try {
      await cambiarEstado(solicitud.id, nuevoEstado);
    } catch (err) {
      setErrorEstado(err.message);
    }
  };

  return (
    <section className="pagina-detalle">
      {volver}
      <article className="tarjeta-detalle">
        <div className="tarjeta-cabecera">
          <h2>{solicitud.titulo}</h2>
          <button className={`boton-favorito ${esFavorito ? 'activo' : ''}`} onClick={() => dispatch(alternarFavorito(solicitud.id))}>
            {esFavorito ? '★ En favoritos' : '☆ Marcar como favorito'}
          </button>
        </div>

        <p><strong>Estudiante:</strong> {solicitud.estudianteNombre}</p>
        <p><strong>Tipo:</strong> {solicitud.tipo}</p>
        <p className="descripcion">{solicitud.descripcion}</p>
        <p className="fecha">Registrado: {new Date(solicitud.fechaRegistro).toLocaleString('es-PE')}</p>

        {esAdmin ? (
          <div className="campo">
            <label htmlFor="estado">Estado (solo administradores; se guarda en la API):</label>
            <select id="estado" value={solicitud.estado} onChange={(e) => alCambiarEstado(e.target.value)}>
              {ESTADOS_SOLICITUD.map((estado) => <option key={estado} value={estado}>{estado}</option>)}
            </select>
            {errorEstado && <small className="error" role="alert">{errorEstado}</small>}
          </div>
        ) : (
          <p><strong>Estado:</strong> <span className={`etiqueta-estado estado-${solicitud.estado.replace(/\s+/g, '-')}`}>{solicitud.estado}</span></p>
        )}
      </article>
    </section>
  );
}
