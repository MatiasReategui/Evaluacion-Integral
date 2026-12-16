import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSolicitudes } from '../context/SolicitudesContext.jsx';
import { TIPOS_SOLICITUD } from '../data/catalogos.js';

export default function NuevaSolicitud() {
  const { registrarSolicitud } = useSolicitudes();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    estudianteNombre: '',
    tipo: TIPOS_SOLICITUD[0],
    titulo: '',
    descripcion: ''
  });
  const [errores, setErrores] = useState({});
  const [errorEnvio, setErrorEnvio] = useState('');
  const [enviando, setEnviando] = useState(false);

  const actualizarCampo = (campo, valor) => setForm((actual) => ({ ...actual, [campo]: valor }));

  const validar = () => {
    const nuevos = {};
    if (form.estudianteNombre.trim().length < 3) nuevos.estudianteNombre = 'El nombre debe tener al menos 3 caracteres.';
    if (form.titulo.trim().length < 5) nuevos.titulo = 'El título debe tener al menos 5 caracteres.';
    if (form.descripcion.trim().length < 15) nuevos.descripcion = 'La descripción debe tener al menos 15 caracteres.';
    setErrores(nuevos);
    return Object.keys(nuevos).length === 0;
  };

  const manejarEnvio = async (evento) => {
    evento.preventDefault();
    setErrorEnvio('');
    if (!validar()) return;

    setEnviando(true);
    try {
      await registrarSolicitud(form);
      navigate('/solicitudes');
    } catch (err) {
      // Si la API devolvió errores por campo (400), se muestran junto a cada campo.
      if (err.detalles) setErrores(err.detalles);
      setErrorEnvio(err.message);
      setEnviando(false);
    }
  };

  return (
    <section className="pagina-formulario">
      <h2>Registrar nueva solicitud</h2>

      <form onSubmit={manejarEnvio} noValidate>
        <div className="campo">
          <label htmlFor="estudianteNombre">Nombre del estudiante</label>
          <input id="estudianteNombre" type="text" value={form.estudianteNombre}
            onChange={(e) => actualizarCampo('estudianteNombre', e.target.value)} />
          {errores.estudianteNombre && <small className="error">{errores.estudianteNombre}</small>}
        </div>

        <div className="campo">
          <label htmlFor="tipo">Tipo de solicitud</label>
          <select id="tipo" value={form.tipo} onChange={(e) => actualizarCampo('tipo', e.target.value)}>
            {TIPOS_SOLICITUD.map((tipo) => <option key={tipo} value={tipo}>{tipo}</option>)}
          </select>
          {errores.tipo && <small className="error">{errores.tipo}</small>}
        </div>

        <div className="campo">
          <label htmlFor="titulo">Título</label>
          <input id="titulo" type="text" value={form.titulo} onChange={(e) => actualizarCampo('titulo', e.target.value)} />
          {errores.titulo && <small className="error">{errores.titulo}</small>}
        </div>

        <div className="campo">
          <label htmlFor="descripcion">Descripción</label>
          <textarea id="descripcion" rows={4} value={form.descripcion}
            onChange={(e) => actualizarCampo('descripcion', e.target.value)} />
          {errores.descripcion && <small className="error">{errores.descripcion}</small>}
        </div>

        <button type="submit" disabled={enviando}>{enviando ? 'Registrando…' : 'Registrar solicitud'}</button>
        {errorEnvio && <p className="mensaje-error" role="alert">{errorEnvio}</p>}
      </form>
    </section>
  );
}
