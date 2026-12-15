import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';

// Valores ficticios SOLO para pruebas automáticas (no son credenciales reales).
process.env.JWT_SECRET = 'secreto-solo-para-pruebas-automaticas-0123456789';
process.env.DEMO_USER_EMAIL = 'admin@example.com';
process.env.DEMO_USER_PASSWORD = 'clave-de-prueba-admin';
process.env.CORS_ORIGIN = 'http://localhost:5173';
process.env.LOG_LEVEL = 'error'; // silencia los logs durante las pruebas
process.env.LOGIN_RATE_LIMIT_MAX = '5';
delete process.env.MONGODB_URI;
// Para correr la MISMA suite contra MongoDB real: TEST_MONGODB_URI=... (la base debe terminar en "_test").
if (process.env.TEST_MONGODB_URI) {
  if (!/\/[^/?]*_test(\?|$)/.test(process.env.TEST_MONGODB_URI)) {
    throw new Error('TEST_MONGODB_URI debe apuntar a una base cuyo nombre termine en "_test".');
  }
  process.env.MONGODB_URI = process.env.TEST_MONGODB_URI;
}

const ORIGEN = 'http://localhost:5173';
let servidor, base, repo, config, iniciarDatos;
let admin; // { cookie, csrf }
let estudiante; // { cookie, csrf }

const cookieDe = (r) => r.headers.getSetCookie().find((c) => c.startsWith(config.cookie.nombre + '='));
const json = { 'Content-Type': 'application/json' };

async function iniciarSesion(email, password) {
  const r = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: json, body: JSON.stringify({ email, password }) });
  const cuerpo = await r.json();
  return { r, cuerpo, cookie: cookieDe(r)?.split(';')[0], csrf: cuerpo.csrfToken };
}
const con = (s, extra = {}) => ({ ...json, Cookie: s.cookie, 'X-CSRF-Token': s.csrf, Origin: ORIGEN, ...extra });
const post = (ruta, cuerpo, headers = json) => fetch(`${base}${ruta}`, { method: 'POST', headers, body: JSON.stringify(cuerpo) });

before(async () => {
  ({ config } = await import('../src/config.js'));
  ({ repo, iniciarDatos } = await import('../src/data/index.js'));
  const { default: bcrypt } = await import('bcryptjs');
  const { app } = await import('../src/app.js');
  await iniciarDatos();
  await repo.usuarios.guardar({ nombre: 'Estudiante Prueba', email: 'estudiante@example.com', passwordHash: await bcrypt.hash('clave-estudiante-1', 4), rol: 'estudiante' });
  await new Promise((ok) => { servidor = app.listen(0, ok); });
  base = `http://127.0.0.1:${servidor.address().port}`;
  admin = await iniciarSesion('admin@example.com', 'clave-de-prueba-admin');
  estudiante = await iniciarSesion('estudiante@example.com', 'clave-estudiante-1');
});
after(async () => {
  if (process.env.TEST_MONGODB_URI) {
    const { default: mongoose } = await import('mongoose');
    await mongoose.connection.dropDatabase(); // solo bases "_test" (validado arriba)
  }
  servidor.close();
  await repo.desconectar();
});

// ───────────── Autenticación y sesión por cookie ─────────────
test('login: cookie httpOnly + SameSite, y el JWT NO viaja en el cuerpo', async () => {
  const { r, cuerpo } = admin;
  assert.equal(r.status, 200);
  const c = cookieDe(r);
  assert.match(c, /HttpOnly/i);
  assert.match(c, /SameSite=Lax/i);
  assert.match(c, /Path=\//);
  assert.equal(cuerpo.token, undefined);
  assert.ok(cuerpo.csrfToken.length >= 32);
  assert.equal(cuerpo.usuario.email, 'admin@example.com');
  assert.equal(cuerpo.usuario.rol, 'admin');
  assert.equal(cuerpo.usuario.passwordHash, undefined);
  assert.equal(cuerpo.usuario.password, undefined);
});

test('login incorrecto o email desconocido → 401 con el mismo mensaje y sin cookie', async () => {
  const a = await post('/api/auth/login', { email: 'admin@example.com', password: 'mala' });
  const b = await post('/api/auth/login', { email: 'otro@example.com', password: 'clave-de-prueba-admin' });
  assert.equal(a.status, 401);
  assert.equal(b.status, 401);
  assert.equal((await a.json()).error, (await b.json()).error);
  assert.equal(cookieDe(a), undefined);
});

test('login con datos inválidos o con operadores NoSQL → 400', async () => {
  assert.equal((await post('/api/auth/login', {})).status, 400);
  assert.equal((await post('/api/auth/login', { email: 123, password: {} })).status, 400);
  assert.equal((await post('/api/auth/login', { email: { $ne: '' }, password: { $ne: '' } })).status, 400);
});

test('/me restaura la sesión desde la cookie y entrega el token CSRF', async () => {
  const r = await fetch(`${base}/api/auth/me`, { headers: { Cookie: admin.cookie } });
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.usuario.email, 'admin@example.com');
  assert.equal(j.csrfToken, admin.csrf);
});

test('/me sin sesión o con cookie manipulada responde 200 con usuario:null (sin error)', async () => {
  const a = await fetch(`${base}/api/auth/me`);
  assert.equal(a.status, 200);
  assert.deepEqual(await a.json(), { usuario: null });
  const b = await fetch(`${base}/api/auth/me`, { headers: { Cookie: admin.cookie.slice(0, -3) + 'abc' } });
  assert.deepEqual(await b.json(), { usuario: null });
});

test('sin cookie, con cookie manipulada o con JWT de otro secreto → 401', async () => {
  assert.equal((await fetch(`${base}/api/solicitudes`)).status, 401);
  const manipulada = admin.cookie.slice(0, -3) + 'abc';
  const r = await fetch(`${base}/api/solicitudes`, { headers: { Cookie: manipulada } });
  assert.equal(r.status, 401);
  assert.equal((await r.json()).codigo, 'TOKEN_INVALIDO');
  const falso = jwt.sign({ rol: 'admin', csrf: 'x' }, 'otro-secreto-distinto-de-32-caracteres-xx', { subject: '1' });
  assert.equal((await fetch(`${base}/api/solicitudes`, { headers: { Cookie: `${config.cookie.nombre}=${falso}` } })).status, 401);
});

test('JWT sin firma (alg none) → 401', async () => {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const sinFirma = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: '1', rol: 'admin', csrf: 'x', exp: 9999999999 })}.`;
  assert.equal((await fetch(`${base}/api/solicitudes`, { headers: { Cookie: `${config.cookie.nombre}=${sinFirma}` } })).status, 401);
});

test('token vencido → 401 TOKEN_EXPIRADO', async () => {
  const vencido = jwt.sign({ nombre: 'x', email: 'x@x.com', rol: 'admin', csrf: 'x' }, config.jwtSecret, { subject: '1', expiresIn: -10, algorithm: 'HS256' });
  const r = await fetch(`${base}/api/solicitudes`, { headers: { Cookie: `${config.cookie.nombre}=${vencido}` } });
  assert.equal(r.status, 401);
  assert.equal((await r.json()).codigo, 'TOKEN_EXPIRADO');
});

test('logout borra la cookie (exige CSRF)', async () => {
  const s = await iniciarSesion('admin@example.com', 'clave-de-prueba-admin');
  assert.equal((await fetch(`${base}/api/auth/logout`, { method: 'POST', headers: { Cookie: s.cookie } })).status, 403);
  const r = await fetch(`${base}/api/auth/logout`, { method: 'POST', headers: con(s) });
  assert.equal(r.status, 204);
  assert.match(cookieDe(r), /Expires=Thu, 01 Jan 1970/);
});

// ───────────── Datos (MongoDB o memoria) ─────────────
test('GET /api/solicitudes lista las solicitudes iniciales con id string', async () => {
  const r = await fetch(`${base}/api/solicitudes`, { headers: { Cookie: admin.cookie } });
  assert.equal(r.status, 200);
  const lista = await r.json();
  assert.ok(lista.length >= 5);
  assert.match(lista[0].id, /^[a-f0-9]{24}$/);
  assert.equal(lista[0]._id, undefined);
});

test('filtro por estado y estado inválido', async () => {
  const r = await fetch(`${base}/api/solicitudes?estado=Pendiente`, { headers: { Cookie: admin.cookie } });
  assert.ok((await r.json()).every((s) => s.estado === 'Pendiente'));
  assert.equal((await fetch(`${base}/api/solicitudes?estado=Inventado`, { headers: { Cookie: admin.cookie } })).status, 400);
});

test('crear solicitud válida → 201 y se puede consultar por id', async () => {
  const datos = { estudianteNombre: 'Ana Prueba', tipo: 'Convalidación', titulo: 'Convalidar Cálculo I', descripcion: 'Solicito convalidar el curso de Cálculo I.' };
  const r = await fetch(`${base}/api/solicitudes`, { method: 'POST', headers: con(admin), body: JSON.stringify(datos) });
  assert.equal(r.status, 201);
  const creada = await r.json();
  assert.equal(creada.estado, 'Pendiente');
  const g = await fetch(`${base}/api/solicitudes/${creada.id}`, { headers: { Cookie: admin.cookie } });
  assert.equal((await g.json()).titulo, 'Convalidar Cálculo I');
});

test('crear con datos inválidos → 400 con detalles; id inexistente o mal formado → 404', async () => {
  const r = await fetch(`${base}/api/solicitudes`, { method: 'POST', headers: con(admin), body: JSON.stringify({ titulo: 'a', tipo: 'Otra' }) });
  assert.equal(r.status, 400);
  assert.ok((await r.json()).detalles.titulo);
  assert.equal((await fetch(`${base}/api/solicitudes/aaaaaaaaaaaaaaaaaaaaaaaa`, { headers: { Cookie: admin.cookie } })).status, 404);
  assert.equal((await fetch(`${base}/api/solicitudes/abc`, { headers: { Cookie: admin.cookie } })).status, 404);
  assert.equal((await fetch(`${base}/api/solicitudes/%7B%22$ne%22:1%7D`, { headers: { Cookie: admin.cookie } })).status, 404);
});

// ───────────── Autorización por rol ─────────────
test('autorización: el estudiante puede crear pero NO cambiar el estado (403); el admin sí', async () => {
  const lista = await (await fetch(`${base}/api/solicitudes`, { headers: { Cookie: admin.cookie } })).json();
  const id = lista[0].id;
  const prohibido = await fetch(`${base}/api/solicitudes/${id}/estado`, { method: 'PATCH', headers: con(estudiante), body: JSON.stringify({ estado: 'Aprobada' }) });
  assert.equal(prohibido.status, 403);
  assert.equal((await prohibido.json()).codigo, 'SIN_PERMISO');
  const ok = await fetch(`${base}/api/solicitudes/${id}/estado`, { method: 'PATCH', headers: con(admin), body: JSON.stringify({ estado: 'En revisión' }) });
  assert.equal(ok.status, 200);
  assert.equal((await ok.json()).estado, 'En revisión');
  const malo = await fetch(`${base}/api/solicitudes/${id}/estado`, { method: 'PATCH', headers: con(admin), body: JSON.stringify({ estado: { $ne: 1 } }) });
  assert.equal(malo.status, 400);
});

// ───────────── CSRF ─────────────
test('CSRF: POST con cookie válida pero SIN token → 403 CSRF_INVALIDO', async () => {
  const r = await fetch(`${base}/api/solicitudes`, { method: 'POST', headers: { ...json, Cookie: admin.cookie }, body: '{}' });
  assert.equal(r.status, 403);
  assert.equal((await r.json()).codigo, 'CSRF_INVALIDO');
});

test('CSRF: token de otra sesión o adulterado → 403', async () => {
  const r = await fetch(`${base}/api/solicitudes`, { method: 'POST', headers: { ...json, Cookie: admin.cookie, 'X-CSRF-Token': estudiante.csrf }, body: '{}' });
  assert.equal(r.status, 403);
  const r2 = await fetch(`${base}/api/solicitudes`, { method: 'POST', headers: { ...json, Cookie: admin.cookie, 'X-CSRF-Token': 'x' }, body: '{}' });
  assert.equal(r2.status, 403);
});

test('CSRF: petición con cookie y token correctos pero desde un Origin ajeno → 403 ORIGEN_NO_PERMITIDO', async () => {
  const r = await fetch(`${base}/api/solicitudes`, { method: 'POST', headers: con(admin, { Origin: 'https://sitio-malicioso.example' }), body: '{}' });
  assert.equal(r.status, 403);
  assert.equal((await r.json()).codigo, 'ORIGEN_NO_PERMITIDO');
});

// ───────────── XSS e inyección ─────────────
test('XSS: las etiquetas HTML se eliminan antes de guardar', async () => {
  const datos = {
    estudianteNombre: '<b>Eve</b> Hacker', tipo: 'Convalidación',
    titulo: 'Titulo <script>alert(1)</script> seguro',
    descripcion: 'Descripción con <img src=x onerror=alert(document.cookie)> contenido válido.'
  };
  const r = await fetch(`${base}/api/solicitudes`, { method: 'POST', headers: con(admin), body: JSON.stringify(datos) });
  assert.equal(r.status, 201);
  const s = await r.json();
  for (const campo of ['estudianteNombre', 'titulo', 'descripcion']) assert.ok(!/[<>]/.test(s[campo]), `${campo} conserva marcado: ${s[campo]}`);
  assert.ok(!/onerror|<script/i.test(JSON.stringify(s)) || !/[<>]/.test(JSON.stringify(s)));
});

test('NoSQL: claves con $ o . en el cuerpo → 400', async () => {
  const r = await fetch(`${base}/api/solicitudes`, { method: 'POST', headers: con(admin), body: JSON.stringify({ titulo: { $gt: '' }, 'a.b': 1 }) });
  assert.equal(r.status, 400);
});

test('JSON malformado → 400; cuerpo demasiado grande → 413', async () => {
  assert.equal((await fetch(`${base}/api/auth/login`, { method: 'POST', headers: json, body: '{malo' })).status, 400);
  const grande = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: json, body: JSON.stringify({ email: 'a'.repeat(60000), password: 'x' }) });
  assert.equal(grande.status, 413);
});

// ───────────── Helmet y cabeceras ─────────────
test('Helmet: cabeceras de seguridad presentes y sin x-powered-by', async () => {
  const r = await fetch(`${base}/health`);
  const h = r.headers;
  assert.equal(h.get('x-powered-by'), null);
  assert.equal(h.get('x-content-type-options'), 'nosniff');
  assert.match(h.get('content-security-policy'), /default-src 'none'/);
  assert.match(h.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.match(h.get('strict-transport-security'), /max-age=63072000/);
  assert.equal(h.get('referrer-policy'), 'no-referrer');
  assert.ok(h.get('cross-origin-opener-policy'));
});

test('las respuestas de /api no se almacenan en caché', async () => {
  const r = await fetch(`${base}/api/solicitudes`, { headers: { Cookie: admin.cookie } });
  assert.equal(r.headers.get('cache-control'), 'no-store');
});

test('CORS: solo el origen permitido, con credenciales', async () => {
  const ok = await fetch(`${base}/api/auth/me`, { headers: { Origin: ORIGEN } });
  assert.equal(ok.headers.get('access-control-allow-origin'), ORIGEN);
  assert.equal(ok.headers.get('access-control-allow-credentials'), 'true');
  const mal = await fetch(`${base}/api/auth/me`, { headers: { Origin: 'https://sitio-malicioso.example' } });
  assert.equal(mal.headers.get('access-control-allow-origin'), null);
});

// ───────────── Operación ─────────────
test('/health informa el estado de la base de datos y las métricas', async () => {
  const j = await (await fetch(`${base}/health`)).json();
  assert.equal(j.status, 'ok');
  assert.equal(j.baseDeDatos.conectada, true);
  assert.ok(['memoria', 'mongodb'].includes(j.baseDeDatos.tipo));
  assert.ok(j.peticiones.total >= 1);
});

test('ruta inexistente → 404 JSON', async () => {
  const r = await fetch(`${base}/api/no-existe`);
  assert.equal(r.status, 404);
  assert.equal((await r.json()).codigo, 'NO_ENCONTRADO');
});

// Esta prueba va al final: agota el límite de intentos fallidos de login.
test('fuerza bruta: tras 5 intentos fallidos el login responde 429', async () => {
  let ultimo;
  for (let i = 0; i < 8; i++) ultimo = await post('/api/auth/login', { email: 'admin@example.com', password: 'incorrecta' });
  assert.equal(ultimo.status, 429);
  assert.equal((await ultimo.json()).codigo, 'DEMASIADOS_INTENTOS');
});
