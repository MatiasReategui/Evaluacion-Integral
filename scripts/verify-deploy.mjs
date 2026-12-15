const base = (process.argv[2] ?? '').replace(/\/+$/, '');
if (!/^https?:\/\//.test(base)) {
  console.error('Uso: node scripts/verify-deploy.mjs <URL-base>   (ej. https://mi-proyecto.vercel.app)');
  process.exit(2);
}

const pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const resultados = [];
const registrar = (nombre, ok, detalle = '') => {
  resultados.push(ok);
  console.log(`${ok ? '✅' : '❌'} ${nombre}${detalle ? `  (${detalle})` : ''}`);
};

async function pedir(ruta) {
  const t0 = performance.now();
  const r = await fetch(base + ruta, { redirect: 'follow', headers: { 'Cache-Control': 'no-cache' } });
  return { r, texto: await r.text(), ms: Math.round(performance.now() - t0) };
}


const sello = (html, tipo) => html.match(new RegExp(`sello-${tipo}">[^<]*<strong>([^<]*)</strong>`))?.[1] ?? null;

console.log(`\nVerificando ${base}\n`);


const rutas = [
  ['/', 200, 'Plataforma de Gestión'],
  ['/tramites', 200, 'Trámites académicos'],
  ['/tramites/convalidacion', 200, 'Requisitos'],
  ['/tramites/no-existe', 404, null],
  ['/solicitudes', 200, 'Solicitudes académicas'],
  ['/solicitudes?estado=Pendiente', 200, 'Pendiente'],
  ['/solicitudes/3', 200, 'Traslado de sede'],
  ['/solicitudes/999', 404, null],
  ['/ruta-inventada', 404, null]
];
for (const [ruta, esperado, texto] of rutas) {
  try {
    const { r, texto: html, ms } = await pedir(ruta);
    const ok = r.status === esperado && (!texto || html.includes(texto));
    registrar(`GET ${ruta} → ${esperado}`, ok, `obtuvo ${r.status}, ${ms} ms`);
  } catch (e) {
    registrar(`GET ${ruta} → ${esperado}`, false, e.message);
  }
}


try {
  const { r, texto } = await pedir('/api/health');
  const j = JSON.parse(texto);
  registrar('GET /api/health devuelve status "ok"', r.status === 200 && j.status === 'ok', `ambiente: ${j.ambiente}`);
} catch (e) { registrar('GET /api/health', false, e.message); }
try {
  const { r, texto } = await pedir('/api/solicitudes');
  const j = JSON.parse(texto);
  registrar('GET /api/solicitudes devuelve una lista', r.status === 200 && Array.isArray(j) && j.length > 0, `${j.length} elementos`);
} catch (e) { registrar('GET /api/solicitudes', false, e.message); }


console.log('\nComprobando SSG vs SSR (dos visitas separadas por 1,2 s)…');
try {
  const a = await pedir('/tramites'); const s1 = await pedir('/solicitudes');
  await pausa(1200);
  const b = await pedir('/tramites'); const s2 = await pedir('/solicitudes');
  const [g1, g2, r1, r2] = [sello(a.texto, 'ssg'), sello(b.texto, 'ssg'), sello(s1.texto, 'ssr'), sello(s2.texto, 'ssr')];
  registrar('SSG: /tramites mantiene la misma hora de generación', Boolean(g1) && g1 === g2, g1);
  registrar('SSR: /solicitudes cambia la hora de renderizado en cada visita', Boolean(r1) && Boolean(r2) && r1 !== r2, `${r1}  →  ${r2}`);
} catch (e) {
  registrar('Comprobación SSG/SSR', false, e.message);
}

const fallos = resultados.filter((x) => !x).length;
console.log(`\n${resultados.length - fallos}/${resultados.length} comprobaciones correctas.${fallos ? ' REVISA LOS ❌.' : ' Despliegue verificado.'}\n`);
process.exit(fallos ? 1 : 0);
