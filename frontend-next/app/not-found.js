import Link from 'next/link';

export const metadata = { title: 'No encontrado' };

export default function NotFound() {
  return (
    <section>
      <h1>Página no encontrada</h1>
      <p>El recurso que buscas no existe o fue movido.</p>
      <Link className="boton" href="/">Volver al inicio</Link>
    </section>
  );
}
