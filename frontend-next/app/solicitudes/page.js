import Link from 'next/link';
import { ESTADOS, formatearFecha, obtenerSolicitudes } from '@/lib/data';
import { logger } from '@/lib/logger';

export const metadata = { title: 'Solicitudes' };

export const dynamic = 'force-dynamic';

export default async function Solicitudes({ searchParams }) {
  const { estado } = await searchParams;
  const filtro = ESTADOS.includes(estado) ? estado : undefined;
  const solicitudes = await obtenerSolicitudes({ estado: filtro });
  const renderizadaEn = new Date().toISOString();

  logger.info('ssr_solicitudes', { filtro: filtro ?? 'todos', total: solicitudes.length });

  return (
    <section>
      <h1>Solicitudes académicas</h1>
      <p className="sello sello-ssr">SSR · Renderizada en el servidor: <strong>{formatearFecha(renderizadaEn)}</strong></p>

      <div className="filtros">
        <Link href="/solicitudes" className={!filtro ? 'activo' : ''}>Todas</Link>
        {ESTADOS.map((e) => (
          <Link key={e} href={`/solicitudes?estado=${encodeURIComponent(e)}`} className={filtro === e ? 'activo' : ''}>{e}</Link>
        ))}
      </div>

      <ul className="tarjetas">
        {solicitudes.map((s) => (
          <li key={s.id} className="tarjeta">
            <Link href={`/solicitudes/${s.id}`} className="tarjeta-titulo">#{s.id} · {s.titulo}</Link>
            <small>{s.estudianteNombre} · {s.tipo}</small>
            <span className={`estado estado-${s.estado.replace(/\s+/g, '-')}`}>{s.estado}</span>
          </li>
        ))}
      </ul>
      {solicitudes.length === 0 && <p>No hay solicitudes con este estado.</p>}
    </section>
  );
}
