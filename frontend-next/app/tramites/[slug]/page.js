import Link from 'next/link';
import { notFound } from 'next/navigation';
import { formatearFecha, obtenerTramitePorSlug, obtenerTramites } from '@/lib/data';


export function generateStaticParams() {
  return obtenerTramites().map((t) => ({ slug: t.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const tramite = obtenerTramitePorSlug(slug);
  return { title: tramite ? tramite.nombre : 'Trámite' };
}

const generadaEn = new Date().toISOString();

export default async function DetalleTramite({ params }) {
  const { slug } = await params;
  const tramite = obtenerTramitePorSlug(slug);
  if (!tramite) notFound();

  return (
    <section>
      <Link href="/tramites" className="volver">&larr; Volver a trámites</Link>
      <h1>{tramite.nombre}</h1>
      <p className="sello sello-ssg">SSG · Página generada en el build: <strong>{formatearFecha(generadaEn)}</strong></p>
      <p>{tramite.resumen}</p>
      <p><strong>Plazo de atención:</strong> {tramite.plazo}</p>
      <h2>Requisitos</h2>
      <ul>{tramite.requisitos.map((r) => <li key={r}>{r}</li>)}</ul>
    </section>
  );
}
