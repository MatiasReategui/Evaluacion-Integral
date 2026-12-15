import Link from 'next/link';
import { notFound } from 'next/navigation';
import { formatearFecha, obtenerSolicitudPorId } from '@/lib/data';
import { logger } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const { id } = await params;
  const s = await obtenerSolicitudPorId(id);
  return { title: s ? `Solicitud #${s.id}` : 'Solicitud' };
}

export default async function DetalleSolicitud({ params }) {
  const { id } = await params;
  const solicitud = await obtenerSolicitudPorId(id);
  if (!solicitud) {
    logger.warn('ssr_solicitud_no_encontrada', { id });
    notFound();
  }
  const renderizadaEn = new Date().toISOString();

  return (
    <section>
      <Link href="/solicitudes" className="volver">&larr; Volver a solicitudes</Link>
      <h1>{solicitud.titulo}</h1>
      <p className="sello sello-ssr">SSR · Renderizada en el servidor: <strong>{formatearFecha(renderizadaEn)}</strong></p>
      <span className={`estado estado-${solicitud.estado.replace(/\s+/g, '-')}`}>{solicitud.estado}</span>
      <p><strong>Estudiante:</strong> {solicitud.estudianteNombre}</p>
      <p><strong>Tipo:</strong> {solicitud.tipo}</p>
      <p>{solicitud.descripcion}</p>
      <p><small>Registrada: {formatearFecha(solicitud.fechaRegistro)}</small></p>
    </section>
  );
}
