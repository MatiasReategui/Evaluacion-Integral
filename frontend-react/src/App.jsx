import { Routes, Route } from 'react-router-dom';
import NavBar from './components/NavBar.jsx';
import RutaProtegida from './auth/RutaProtegida.jsx';
import Inicio from './pages/Inicio.jsx';
import Login from './pages/Login.jsx';
import ListadoSolicitudes from './pages/ListadoSolicitudes.jsx';
import NuevaSolicitud from './pages/NuevaSolicitud.jsx';
import DetalleSolicitud from './pages/DetalleSolicitud.jsx';
import AcercaComparacion from './pages/AcercaComparacion.jsx';
import './App.css';

export default function App() {
  return (
    <>
      <NavBar />
      <main className="contenedor">
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/login" element={<Login />} />
          <Route path="/acerca" element={<AcercaComparacion />} />
          {/* Rutas que exigen sesión JWT */}
          <Route element={<RutaProtegida />}>
            <Route path="/solicitudes" element={<ListadoSolicitudes />} />
            <Route path="/solicitudes/nueva" element={<NuevaSolicitud />} />
            <Route path="/solicitudes/:id" element={<DetalleSolicitud />} />
          </Route>
          <Route path="*" element={<Inicio />} />
        </Routes>
      </main>
    </>
  );
}
