import { NavLink } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { useAuth } from '../auth/AuthContext.jsx';

export default function NavBar() {
  const cantidadFavoritos = useSelector((estado) => estado.idsFavoritos.length);
  const { autenticado, usuario, cerrarSesion } = useAuth();

  return (
    <nav className="barra-navegacion">
      <span className="marca">🎓 Solicitudes Académicas · React + API</span>
      <NavLink to="/" end>Inicio</NavLink>
      {autenticado && <NavLink to="/solicitudes" end>Listado</NavLink>}
      {autenticado && <NavLink to="/solicitudes/nueva">Nueva solicitud</NavLink>}
      <NavLink to="/acerca">Context vs Redux</NavLink>
      <span className="contador-favoritos">★ {cantidadFavoritos}</span>
      {autenticado ? (
        <>
          <span className="usuario-sesion">{usuario.nombre}</span>
          <button type="button" className="boton-salir" onClick={() => cerrarSesion()}>Cerrar sesión</button>
        </>
      ) : (
        <NavLink to="/login">Iniciar sesión</NavLink>
      )}
    </nav>
  );
}
