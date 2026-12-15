import Link from 'next/link';
import BuildInfo from '@/components/BuildInfo';
import './globals.css';

export const metadata = {
  title: { default: 'Plataforma de Solicitudes Académicas', template: '%s · Solicitudes Académicas' },
  description: 'Trámites y estado de solicitudes académicas (PA4 - Programación Web II).'
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>
        <nav className="barra">
          <span className="marca">🎓 Solicitudes Académicas · Next.js</span>
          <Link href="/">Inicio</Link>
          <Link href="/tramites">Trámites</Link>
          <Link href="/solicitudes">Solicitudes</Link>
        </nav>
        <main className="contenedor">{children}</main>
        <BuildInfo />
      </body>
    </html>
  );
}
