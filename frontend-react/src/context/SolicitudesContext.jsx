import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { solicitudesApi } from '../api/solicitudesApi.js';
import { useAuth } from '../auth/AuthContext.jsx';


const SolicitudesContext = createContext(undefined);
const SIN_SOLICITUDES = []; 

export function SolicitudesProvider({ children }) {
  const { autenticado, usuario } = useAuth();
  const [version, setVersion] = useState(0);
  const [resultado, setResultado] = useState({ clave: null, datos: [], error: '' });
  const claveActual = autenticado ? `${usuario.id}:${version}` : null;

  useEffect(() => {
    if (!claveActual) return undefined;
    let cancelado = false;
    solicitudesApi
      .listar()
      .then((datos) => !cancelado && setResultado({ clave: claveActual, datos, error: '' }))
      .catch((err) => !cancelado && setResultado({ clave: claveActual, datos: [], error: err.message }));
    return () => {
      cancelado = true;
    };
  }, [claveActual]);

  const cargando = Boolean(claveActual) && resultado.clave !== claveActual;
  const solicitudes = claveActual && resultado.clave === claveActual ? resultado.datos : SIN_SOLICITUDES;
  const error = claveActual && resultado.clave === claveActual ? resultado.error : '';

  const recargar = useCallback(() => setVersion((v) => v + 1), []);

 
  const registrarSolicitud = useCallback(async (datos) => {
    const nueva = await solicitudesApi.crear(datos);
    setResultado((r) => ({ ...r, datos: [nueva, ...r.datos] }));
    return nueva;
  }, []);

  const cambiarEstado = useCallback(async (id, estado) => {
    const actualizada = await solicitudesApi.cambiarEstado(id, estado);
    setResultado((r) => ({ ...r, datos: r.datos.map((s) => (s.id === actualizada.id ? actualizada : s)) }));
    return actualizada;
  }, []);

  const valor = useMemo(
    () => ({
      solicitudes,
      cargando,
      error,
      recargar,
      registrarSolicitud,
      cambiarEstado,
      obtenerPorId: (id) => solicitudes.find((s) => s.id === id)
    }),
    [solicitudes, cargando, error, recargar, registrarSolicitud, cambiarEstado]
  );

  return <SolicitudesContext.Provider value={valor}>{children}</SolicitudesContext.Provider>;
}


export function useSolicitudes() {
  const contexto = useContext(SolicitudesContext);
  if (contexto === undefined) throw new Error('useSolicitudes debe usarse dentro de un SolicitudesProvider');
  return contexto;
}
