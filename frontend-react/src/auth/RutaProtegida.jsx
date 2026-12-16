import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';


export default function RutaProtegida() {
  const { autenticado, restaurando } = useAuth();
  const ubicacion = useLocation();
  if (restaurando) return <p role="status">Verificando sesión…</p>; // evita un parpadeo hacia /login al recargar
  if (!autenticado) return <Navigate to="/login" replace state={{ desde: ubicacion.pathname }} />;
  return <Outlet />;
}
