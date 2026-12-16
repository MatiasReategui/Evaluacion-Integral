import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

export default function Login() {
  const { autenticado, aviso, iniciarSesion } = useAuth();
  const navigate = useNavigate();
  const ubicacion = useLocation();
  const destino = ubicacion.state?.desde ?? '/solicitudes';

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (autenticado && !enviando) return <Navigate to={destino} replace />;

  const manejarEnvio = async (evento) => {
    evento.preventDefault();
    setError('');
    if (!form.email.trim() || !form.password) {
      setError('Ingresa tu correo y tu contraseña.');
      return;
    }
    setEnviando(true);
    try {
      await iniciarSesion(form.email, form.password);
      navigate(destino, { replace: true });
    } catch (err) {
      setError(err.message);
      setEnviando(false);
    }
  };

  return (
    <section className="pagina-formulario pagina-login">
      <h2>Iniciar sesión</h2>
      {aviso && <p className="mensaje-aviso" role="status">{aviso}</p>}
      <form onSubmit={manejarEnvio} noValidate>
        <div className="campo">
          <label htmlFor="email">Correo</label>
          <input id="email" type="email" autoComplete="username" value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div className="campo">
          <label htmlFor="password">Contraseña</label>
          <input id="password" type="password" autoComplete="current-password" value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <button type="submit" disabled={enviando}>{enviando ? 'Ingresando…' : 'Ingresar'}</button>
        {error && <p className="mensaje-error" role="alert">{error}</p>}
      </form>
    </section>
  );
}
