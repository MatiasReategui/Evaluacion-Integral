import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'frontend-react');
const dist = path.join(raiz, 'dist');
const puerto = Number(process.argv[2] ?? 5000);
const backend = new URL(process.argv[3] ?? 'http://localhost:4000');
const vercel = JSON.parse(fs.readFileSync(path.join(raiz, 'vercel.json'), 'utf8'));

if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('No existe frontend-react/dist. Ejecuta primero: cd frontend-react && npm run build');
  process.exit(1);
}

const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.ico': 'image/x-icon' };
const comprimibles = /^(text\/|image\/svg|application\/json)/;
const coincide = (patron, ruta) => new RegExp(`^${patron.replace(/\(\.\*\)/g, '.*')}$`).test(ruta);

function cabeceras(ruta) {
  const h = {};
  for (const regla of vercel.headers ?? []) {
    if (coincide(regla.source, ruta)) for (const { key, value } of regla.headers) h[key] = value;
  }
  return h;
}

function responder(req, res, estado, tipo, cuerpo, extra = {}) {
  const h = { ...cabeceras(req.url.split('?')[0]), 'Content-Type': tipo, ...extra };
  if (comprimibles.test(tipo) && /gzip/.test(req.headers['accept-encoding'] ?? '')) {
    cuerpo = zlib.gzipSync(cuerpo);
    h['Content-Encoding'] = 'gzip';
    h.Vary = 'Accept-Encoding';
  }
  h['Content-Length'] = cuerpo.length;
  res.writeHead(estado, h);
  res.end(req.method === 'HEAD' ? undefined : cuerpo);
}

http
  .createServer((req, res) => {
    const ruta = decodeURIComponent(req.url.split('?')[0]);
    if (ruta.startsWith('/api/')) {
      const proxy = http.request(
        { host: backend.hostname, port: backend.port, path: req.url, method: req.method, headers: { ...req.headers, host: req.headers.host } },
        (r) => {
          res.writeHead(r.statusCode, { ...r.headers, ...cabeceras(ruta) });
          r.pipe(res);
        }
      );
      proxy.on('error', () => { res.writeHead(502, { 'Content-Type': 'application/json' }); res.end('{"error":"Backend no disponible","codigo":"BACKEND_CAIDO"}'); });
      req.pipe(proxy);
      return;
    }
    const archivo = path.join(dist, path.normalize(ruta).replace(/^(\.\.[/\\])+/, ''));
    if (archivo.startsWith(dist) && fs.existsSync(archivo) && fs.statSync(archivo).isFile()) {
      return responder(req, res, 200, tipos[path.extname(archivo)] ?? 'application/octet-stream', fs.readFileSync(archivo));
    }
    responder(req, res, 200, tipos['.html'], fs.readFileSync(path.join(dist, 'index.html'))); // fallback SPA
  })
  .listen(puerto, () => console.log(`Simulación de Vercel en http://localhost:${puerto}  (API → ${backend.origin})`));
