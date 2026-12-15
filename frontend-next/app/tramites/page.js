import Link from 'next/link';
import { formatearFecha, obtenerTramites } from '@/lib/data';

export const metadata = { title: 'Trámites' };

const generadaEn = new Date().toISOString();

export default function Tramites() {
  const tramites = obtenerTramites();
  return (
    <section>
      <h1>Trámites académicos</h1>
      <p className="sello sello-ssg">SSG · Generada en el build: <strong>{formatearFecha(generadaEn)}</strong></p>
      <ul className="tarjetas">
        {tramites.map((t) => (
          <li key={t.slug} className="tarjeta">
            <Link href={`/tramites/${t.slug}`} className="tarjeta-titulo">{t.nombre}</Link>
            <p>{t.resumen}</p>
            <small>Plazo: {t.plazo}</small>
          </li>
        ))}
      </ul>
    </section>
  );
}
