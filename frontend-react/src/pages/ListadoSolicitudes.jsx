import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSolicitudes } from '../context/SolicitudesContext.jsx';
import { ESTADOS_SOLICITUD } from '../data/catalogos.js';
import SolicitudCard from '../components/SolicitudCard.jsx';

export default function ListadoSolicitudes() {
  const { solicitudes, cargando, error, recargar } = useSolicitudes();
  const [filtroEstado, setFiltroEstado] = useState('Todos');

  // Valor derivado: se calcula en cada render a partir del Context y del filtro local.
  const visibles =
    filtroEstado === 'Todos' ? solicitudes : solicitudes.filter((s) => s.estado === filtroEstado);

  // useEffect: sincroniza el título de la pestaña con la cantidad de solicitudes visibles.
  useEffect(() => {
    document.title = `Solicitudes (${visibles.length}) - Plataforma Académica`;
  }, [visibles.length]);

  return (
    <section className="pagina-listado">
      <header className="cabecera">
        <h2>Solicitudes académicas</h2>
        <Link to="/solicitudes/nueva" className="btn-primario">+ Nueva solicitud</Link>
      </header>

      {cargando && <p>Cargando solicitudes…</p>}

      {error && (
        <div className="mensaje-error" role="alert">
          <p>{error}</p>
          <button type="button" className="btn-secundario" onClick={recargar}>Reintentar</button>
        </div>
      )}

      {!cargando && !error && (
        <>
          <div className="filtros">
            <button className={filtroEstado === 'Todos' ? 'activo' : ''} onClick={() => setFiltroEstado('Todos')}>
              Todos ({solicitudes.length})
            </button>
            {ESTADOS_SOLICITUD.map((estado) => (
              <button key={estado} className={filtroEstado === estado ? 'activo' : ''} onClick={() => setFiltroEstado(estado)}>
                {estado}
              </button>
            ))}
          </div>

          <ul className="tarjetas">
            {visibles.map((solicitud) => (
              <SolicitudCard key={solicitud.id} solicitud={solicitud} />
            ))}
          </ul>
          {visibles.length === 0 && <p>No hay solicitudes con este estado.</p>}
        </>
      )}
    </section>
  );
}
