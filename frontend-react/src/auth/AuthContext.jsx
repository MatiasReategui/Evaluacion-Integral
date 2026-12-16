import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/solicitudesApi.js';
import { fijarTokenCsrf, registrarManejadorSesionInvalida } from '../api/http.js';

const AuthContext = createContext(undefined);

const MENSAJES = {
  TOKEN_EXPIRADO: 'Tu sesión expiró. Inicia sesión nuevamente.',
  TOKEN_INVALIDO: 'Tu sesión ya no es válida. Inicia sesión nuevamente.',
  NO_TOKEN: 'Debes iniciar sesión para continuar.',
  CSRF_INVALIDO: 'Por seguridad se cerró tu sesión. Inicia sesión nuevamente.',
  EXPIRADA_LOCAL: 'Tu sesión expiró. Inicia sesión nuevamente.'
};
const MAX_TIMEOUT = 2 ** 31 - 1;

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(null); 
  const [restaurando, setRestaurando] = useState(true);
  const [aviso, setAviso] = useState('');

  const aplicarSesion = useCallback((datos) => {
    fijarTokenCsrf(datos.csrfToken);
    setSesion({ usuario: datos.usuario, expiraEn: datos.expiraEn });
  }, []);

  const limpiarSesion = useCallback((codigo) => {
    fijarTokenCsrf(null);
    setSesion(null);
    setAviso(codigo ? (MENSAJES[codigo] ?? '') : '');
  }, []);

  const iniciarSesion = useCallback(async (email, password) => {
    const datos = await authApi.login(email, password); // 
    setAviso('');
    aplicarSesion(datos);
    return datos.usuario;
  }, [aplicarSesion]);

  const cerrarSesion = useCallback(async () => {
    try {
      await authApi.logout(); 
    } catch {
     
    }
    limpiarSesion();
  }, [limpiarSesion]);

 
  useEffect(() => {
    let cancelado = false;
    authApi
      .me()
      .then((datos) => !cancelado && datos && aplicarSesion(datos))
      .catch(() => {}) // sin sesión (o API caída): se muestra la app como visitante
      .finally(() => !cancelado && setRestaurando(false));
    return () => {
      cancelado = true;
    };
  }, [aplicarSesion]);


  useEffect(() => {
    registrarManejadorSesionInvalida((codigo) => limpiarSesion(codigo));
    return () => registrarManejadorSesionInvalida(() => {});
  }, [limpiarSesion]);

  
  const expiraEn = sesion?.expiraEn;
  useEffect(() => {
    if (!expiraEn) return undefined;
    const espera = Math.min(Math.max(expiraEn - Date.now(), 0), MAX_TIMEOUT);
    const id = setTimeout(() => limpiarSesion('EXPIRADA_LOCAL'), espera);
    return () => clearTimeout(id);
  }, [expiraEn, limpiarSesion]);

  const valor = useMemo(
    () => ({
      usuario: sesion?.usuario ?? null,
      autenticado: Boolean(sesion),
      esAdmin: sesion?.usuario.rol === 'admin',
      restaurando,
      aviso,
      iniciarSesion,
      cerrarSesion
    }),
    [sesion, restaurando, aviso, iniciarSesion, cerrarSesion]
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}


export function useAuth() {
  const ctx = useContext(AuthContext);
  if (ctx === undefined) throw new Error('useAuth debe usarse dentro de un AuthProvider');
  return ctx;
}
