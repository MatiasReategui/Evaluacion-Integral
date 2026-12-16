export default function AcercaComparacion() {
  return (
    <section className="pagina-acerca">
      <h2>Context API vs. Redux — comparación basada en este proyecto</h2>

      <p>
        En esta SPA conviven ambas soluciones de estado global, aplicadas a necesidades
        distintas y acotadas, para poder comparar su uso con un ejemplo concreto en vez de
        solo en teoría.
      </p>

      <table className="tabla-comparacion">
        <thead>
          <tr>
            <th>Aspecto</th>
            <th>Context API (solicitudes)</th>
            <th>Redux (favoritos)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Qué datos maneja aquí</td>
            <td>Lista completa de solicitudes: leer, registrar, cambiar estado.</td>
            <td>Ids de solicitudes marcadas como favoritas.</td>
          </tr>
          <tr>
            <td>Cómo se define</td>
            <td><code>createContext</code> + <code>useState</code>/<code>useEffect</code> dentro de un <code>Provider</code> propio.</td>
            <td><code>createStore</code> con un reducer puro (<code>favoritosReducer</code>) y acciones simples.</td>
          </tr>
          <tr>
            <td>Cómo se consume</td>
            <td>Hook personalizado <code>useSolicitudes()</code> (envuelve <code>useContext</code>).</td>
            <td><code>useSelector</code> para leer y <code>useDispatch</code> para enviar acciones (de <code>react-redux</code>).</td>
          </tr>
          <tr>
            <td>Curva de configuración</td>
            <td>Mínima: un archivo con el Provider y el hook.</td>
            <td>Un poco más de "ceremonia": tipos de acción, action creators, reducer y store por separado.</td>
          </tr>
          <tr>
            <td>Cuándo conviene en este caso</td>
            <td>
              Datos de dominio relativamente simples, con pocas operaciones (CRUD básico),
              usados por pocas vistas relacionadas entre sí.
            </td>
            <td>
              Un dato transversal, leído desde componentes muy distintos entre sí
              (la barra de navegación, cada tarjeta del listado y el detalle), donde cada
              cambio pasa por una acción explícita (<code>ALTERNAR_FAVORITO</code>) y un
              reducer puro, lo que lo hace fácil de seguir. Con la extensión Redux DevTools
              conectada al store, cada acción quedaría además registrada con su historial;
              en esta práctica no se conectó, para mantener la configuración mínima.
            </td>
          </tr>
        </tbody>
      </table>

      <h3>Conclusión de la comparación</h3>
      <p>
        Para este caso, Context API resultó suficiente y más simple para el estado de
        "solicitudes", porque es un dominio acotado consumido por vistas estrechamente
        relacionadas. Redux se justificó para "favoritos" como ejercicio de la actividad,
        ya que ese tipo de interacción transversal y repetida en muchos componentes pequeños
        es, en proyectos más grandes, uno de los escenarios donde Redux suele preferirse
        por su previsibilidad (un único flujo de datos, acciones explícitas y trazabilidad
        de cada cambio de estado).
      </p>
    </section>
  );
}
