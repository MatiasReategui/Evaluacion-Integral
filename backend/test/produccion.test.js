import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

// Comprueba la configuración de PRODUCCIÓN en procesos hijos (sin conectarse a ninguna base de datos).
const base = {
  PATH: process.env.PATH,
  JWT_SECRET: 'secreto-solo-para-pruebas-automaticas-0123456789',
  DEMO_USER_EMAIL: 'admin@example.com',
  DEMO_USER_PASSWORD: 'clave-de-prueba-admin'
};
const correr = (env, codigo) =>
  spawnSync(process.execPath, ['--input-type=module', '-e', codigo], { env: { ...base, ...env }, encoding: 'utf8', cwd: new URL('..', import.meta.url) });

test('producción sin MONGODB_URI: el servidor NO arranca (falla rápido)', () => {
  const r = correr({ NODE_ENV: 'production' }, "await import('./src/config.js')");
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /MONGODB_URI/);
});

test('producción: cookie Secure con prefijo __Host- y confianza en 1 proxy (Render)', () => {
  const r = correr(
    { NODE_ENV: 'production', MONGODB_URI: 'mongodb://127.0.0.1:1/solicitudes_test' },
    "const { config } = await import('./src/config.js'); console.log(JSON.stringify({ c: config.cookie, t: config.trustProxy }))"
  );
  assert.equal(r.status, 0, r.stderr);
  const { c, t } = JSON.parse(r.stdout);
  assert.deepEqual(c, { nombre: '__Host-sid', secure: true, sameSite: 'lax' });
  assert.equal(t, 1);
});

test('SameSite=None solo se permite en producción (exige Secure/HTTPS)', () => {
  const r = correr({ NODE_ENV: 'development', COOKIE_SAMESITE: 'none' }, "await import('./src/config.js')");
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /COOKIE_SAMESITE/);
});

test('JWT_SECRET corto o ausente impide el arranque', () => {
  assert.notEqual(correr({ JWT_SECRET: 'corto' }, "await import('./src/config.js')").status, 0);
  assert.notEqual(correr({ JWT_SECRET: '' }, "await import('./src/config.js')").status, 0);
});

test('el arranque falla sin exponer la cadena de conexión si Atlas no responde', () => {
  const uri = 'mongodb://usuarioX:ClaveSecretaZ@127.0.0.1:1/solicitudes?serverSelectionTimeoutMS=500';
  const r = spawnSync(process.execPath, ['src/server.js'], { env: { ...base, NODE_ENV: 'production', MONGODB_URI: uri }, encoding: 'utf8', cwd: new URL('..', import.meta.url), timeout: 30000 });
  assert.notEqual(r.status, 0);
  const salida = r.stdout + r.stderr;
  assert.match(salida, /fallo_al_iniciar_base_de_datos/);
  assert.ok(!salida.includes('ClaveSecretaZ'), 'la contraseña de la base de datos no debe aparecer en los logs');
});
