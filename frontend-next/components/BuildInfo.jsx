const ambiente = process.env.NEXT_PUBLIC_APP_ENV ?? 'development';
const compiladoEn = typeof __BUILD_TIME__ !== 'undefined' ? __BUILD_TIME__ : 'modo desarrollo';

export default function BuildInfo() {
  return (
    <footer className="pie">
      <span>Ambiente: <strong>{ambiente}</strong></span>
      <span>Compilado: <strong>{compiladoEn}</strong></span>
      <span>{process.env.NEXT_PUBLIC_APP_NAME ?? 'Plataforma de Solicitudes Académicas'} · PA4</span>
    </footer>
  );
}
