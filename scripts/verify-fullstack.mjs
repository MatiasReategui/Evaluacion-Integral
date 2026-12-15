const [frontUrl, apiUrl] = process.argv.slice(2).map((u) => u?.replace(/\/$/, ''));
const email = process.env.VERIFY_EMAIL;
const password = process.env.VERIFY_PASSWORD;
if (!frontUrl || !/^https?:\/\//.test(frontUrl) || !email || !password) {
  console.error('Uso: VERIFY_EMAIL=... VERIFY_PASSWORD=... node scripts/verify-fullstack.mjs <urlFrontend> [urlBackend]');
  process.exit(2);
}

let fallos = 0;
const comprobar = (ok, texto, detalle = '') => {
  if (!ok) fallos++;
  console.log(`${ok ? '✅' : '❌'} ${texto}${detalle ? `  (${detalle})` : ''}`);
};
const esHttps = frontUrl.startsWith('https://');
const cuerpo = (o) => JSON.stringify(o);
const json = { 'Content-Type': 'application/json' };

console.log(`\nVerificando ${frontUrl}${apiUrl ? `  +  API directa ${apiUrl}` : ''}\n`);

const home = await fetch(frontUrl + '/');
const csp = home.headers.get('content-security-policy') ?? '';
comprobar(home.status === 200, 'Frontend responde 200');
comprobar(/default-src 'self'/.test(csp) && /frame-ancestors 'none'/.test(csp), 'Frontend envía Content-Security-Policy estricta');
comprobar(home.headers.get('x-content-type-options') === 'nosniff', 'Frontend envía X-Content-Type-Options: nosniff');
if (esHttps) {
  comprobar(/max-age=\d+/.test(home.headers.get('strict-transport-security') ?? ''), 'Frontend envía HSTS');
  const http = await fetch(frontUrl.replace('https://', 'http://') + '/', { redirect: 'manual' });
  comprobar([301, 302, 307, 308].includes(http.status) && (http.headers.get('location') ?? '').startsWith('https://'), 'HTTP redirige a HTTPS', `estado ${http.status}`);
}
const spa = await fetch(frontUrl + '/solicitudes');
comprobar(spa.status === 200 && (await spa.text()).includes('<div id="root">'), 'Rutas de la SPA (/solicitudes) devuelven index.html');


const sinSesion = await fetch(frontUrl + '/api/auth/me');
const sinSesionJson = await sinSesion.json().catch(() => null);
comprobar(sinSesion.status === 200 && sinSesionJson?.usuario === null, 'Frontend reenvía /api al backend (GET /api/auth/me sin sesión → usuario:null)');
comprobar((await fetch(frontUrl + '/api/solicitudes')).status === 401, 'Datos protegidos: GET /api/solicitudes sin sesión → 401');

const malo = await fetch(frontUrl + '/api/auth/login', { method: 'POST', headers: json, body: cuerpo({ email, password: password + '-incorrecta' }) });
comprobar(malo.status === 401, 'Login con contraseña incorrecta → 401');

const login = await fetch(frontUrl + '/api/auth/login', { method: 'POST', headers: json, body: cuerpo({ email, password }) });
const sesion = await login.json().catch(() => ({}));
comprobar(login.status === 200 && Boolean(sesion.csrfToken), 'Login correcto → 200 con token CSRF', `estado ${login.status}`);
if (login.status !== 200) { console.log('\nNo se pudo iniciar sesión: se omiten las pruebas siguientes.'); process.exit(1); }
comprobar(sesion.token === undefined, 'El JWT NO viaja en el cuerpo de la respuesta');
const setCookie = login.headers.getSetCookie().find((c) => /^(__Host-)?sid=/.test(c)) ?? '';
comprobar(/HttpOnly/i.test(setCookie), 'Cookie de sesión: HttpOnly');
comprobar(/SameSite=(Lax|Strict)/i.test(setCookie), 'Cookie de sesión: SameSite=Lax/Strict');
if (esHttps) {
  comprobar(/;\s*Secure/i.test(setCookie), 'Cookie de sesión: Secure');
  comprobar(setCookie.startsWith('__Host-sid='), 'Cookie con prefijo __Host- (atada al host, sin Domain)');
}
const cookie = setCookie.split(';')[0];
const autenticado = { Cookie: cookie, 'X-CSRF-Token': sesion.csrfToken, Origin: new URL(frontUrl).origin, ...json };

const lista = await fetch(frontUrl + '/api/solicitudes', { headers: { Cookie: cookie } });
const solicitudes = await lista.json().catch(() => []);
comprobar(lista.status === 200 && Array.isArray(solicitudes) && solicitudes.length > 0 && /^[a-f0-9]{24}$/.test(solicitudes[0]?.id ?? ''), 'Lectura de solicitudes desde la base de datos', `${solicitudes.length} registros`);

const sinCsrf = await fetch(frontUrl + '/api/solicitudes', { method: 'POST', headers: { Cookie: cookie, Origin: new URL(frontUrl).origin, ...json }, body: '{}' });
comprobar(sinCsrf.status === 403, 'CSRF: POST con cookie pero sin X-CSRF-Token → 403');
const otroOrigen = await fetch(frontUrl + '/api/solicitudes', { method: 'POST', headers: { ...autenticado, Origin: 'https://sitio-malicioso.example' }, body: '{}' });
comprobar(otroOrigen.status === 403, 'CSRF: POST desde un Origin no permitido → 403');

const marca = `Verificación automática ${new Date().toISOString()}`;
const crear = await fetch(frontUrl + '/api/solicitudes', {
  method: 'POST', headers: autenticado,
  body: cuerpo({ estudianteNombre: 'Verificador Automático', tipo: 'Convalidación', titulo: marca, descripcion: 'Registro creado por scripts/verify-fullstack.mjs para comprobar la escritura.' })
});
const creada = await crear.json().catch(() => ({}));
comprobar(crear.status === 201 && creada.id, 'Escritura: POST con cookie + CSRF + Origin correctos → 201');
if (creada.id) {
  const leida = await fetch(`${frontUrl}/api/solicitudes/${creada.id}`, { headers: { Cookie: cookie } });
  comprobar(leida.status === 200 && (await leida.json()).titulo === marca, 'Persistencia: el registro recién creado se lee de vuelta');
}
const xss = await fetch(frontUrl + '/api/solicitudes', {
  method: 'POST', headers: autenticado,
  body: cuerpo({ estudianteNombre: 'Verificador XSS', tipo: 'Convalidación', titulo: 'Prueba <script>alert(1)</script> XSS', descripcion: 'Texto con <img src=x onerror=alert(1)> para probar el saneamiento.' })
});
const xssJson = await xss.json().catch(() => ({}));
comprobar(xss.status === 201 && !/[<>]/.test(`${xssJson.titulo}${xssJson.descripcion}`), 'XSS: el marcado HTML se elimina antes de guardar');

const out = await fetch(frontUrl + '/api/auth/logout', { method: 'POST', headers: autenticado });
comprobar(out.status === 204, 'Cierre de sesión → 204');


if (apiUrl) {
  const salud = await fetch(apiUrl + '/health');
  const s = await salud.json().catch(() => ({}));
  comprobar(salud.status === 200 && s.baseDeDatos?.tipo === 'mongodb' && s.baseDeDatos?.conectada === true, 'Backend: /health con MongoDB Atlas conectado', `ambiente ${s.env}, BD ${s.baseDeDatos?.tipo}`);
  comprobar(s.env === 'production', 'Backend: NODE_ENV=production');
  const h = salud.headers;
  comprobar(h.get('x-powered-by') === null, 'Helmet: sin cabecera X-Powered-By');
  comprobar(/default-src 'none'/.test(h.get('content-security-policy') ?? ''), 'Helmet: Content-Security-Policy');
  comprobar(/max-age=\d+/.test(h.get('strict-transport-security') ?? ''), 'Helmet: Strict-Transport-Security');
  comprobar(h.get('x-content-type-options') === 'nosniff' && h.get('x-frame-options') === 'DENY', 'Helmet: nosniff y X-Frame-Options: DENY');
  if (apiUrl.startsWith('https://')) {
    const plano = await fetch(apiUrl.replace('https://', 'http://') + '/health', { redirect: 'manual' });
    comprobar([301, 302, 307, 308].includes(plano.status), 'Backend: HTTP redirige a HTTPS', `estado ${plano.status}`);
  }
}

console.log(fallos === 0 ? '\nTodas las comprobaciones correctas.' : `\n${fallos} comprobación(es) fallaron.`);
process.exit(fallos === 0 ? 0 : 1);
