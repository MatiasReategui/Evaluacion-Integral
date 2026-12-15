import Link from 'next/link';
import { formatearFecha } from '@/lib/data';

const generadaEn = new Date().toISOString();

export default function Inicio() {
  return (
    <section>
      <h1>Plataforma de Gestión de Solicitudes Académicas</h1>
      <p>Frontend en Next.js que combina generación estática (SSG) y renderizado en servidor (SSR) según la naturaleza de cada vista.</p>

      <p className="sello sello-ssg">
        SSG · Esta página se generó en el build: <strong>{formatearFecha(generadaEn)}</strong>
      </p>

      <h2>¿Qué estrategia usa cada vista y por qué?</h2>
      <table className="tabla">
        <thead>
          <tr><th>Vista</th><th>Estrategia</th><th>Justificación</th></tr>
        </thead>
        <tbody>
          <tr>
            <td><Link href="/tramites">/tramites</Link> y <code>/tramites/[slug]</code></td>
            <td><strong>SSG</strong> (ruta dinámica con <code>generateStaticParams</code>)</td>
            <td>Requisitos y plazos casi no cambian y son iguales para todos: se generan una vez, se sirven desde la CDN y cargan más rápido con menos costo de servidor.</td>
          </tr>
          <tr>
            <td><Link href="/solicitudes">/solicitudes</Link> y <code>/solicitudes/[id]</code></td>
            <td><strong>SSR</strong> (ruta dinámica por petición)</td>
            <td>El estado de las solicitudes cambia todo el tiempo y se filtra por parámetros de la URL: debe consultarse en cada petición para no mostrar datos desactualizados.</td>
          </tr>
        </tbody>
      </table>

      <p>Para comprobarlo, recarga <Link href="/solicitudes">Solicitudes</Link>: la hora de renderizado cambia en cada visita, mientras que la de Trámites e Inicio se mantiene fija.</p>
    </section>
  );
}
