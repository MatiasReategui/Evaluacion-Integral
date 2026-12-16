import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { useSolicitudes } from '../context/SolicitudesContext.jsx';

export default function Inicio() {
  const { autenticado, usuario } = useAuth();
  const { solicitudes, cargando, error } = useSolicitudes();
  const totalPendientes = solicitudes.filter((s) => s.estado === 'Pendiente').length;

  return (
    <section className="pagina-inicio">
      <h1>Plataforma de Gestión de Solicitudes Académicas</h1>
      <p>
        SPA en React conectada a una API Node.js con autenticación JWT (PA4). Etapas previas: Hooks,
        React Router, Context API y Redux (PA3).
      </p>

      {!autenticado && (
        <>
          <p>Inicia sesión para consultar y registrar solicitudes.</p>
          <Link to="/login" className="btn-primario">Iniciar sesión</Link>
        </>
      )}

      {autenticado && (
        <>
          <p>Hola, <strong>{usuario.nombre}</strong>.</p>
          {cargando && <p>Cargando resumen…</p>}
          {error && <p className="mensaje-error" role="alert">{error}</p>}
          {!cargando && !error && (
            <div className="tarjetas-resumen">
              <div className="resumen-item">
                <strong>{solicitudes.length}</strong>
                <span>Solicitudes registradas</span>
              </div>
              <div className="resumen-item">
                <strong>{totalPendientes}</strong>
                <span>Pendientes de revisión</span>
              </div>
            </div>
          )}
          <Link to="/solicitudes" className="btn-primario">Ver listado completo</Link>
        </>
      )}
    </section>
  );
}
