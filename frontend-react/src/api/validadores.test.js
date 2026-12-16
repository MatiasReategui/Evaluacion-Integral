import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarSolicitud, validarListaSolicitudes, validarSesion } from './validadores.js';
import { ApiError } from './ApiError.js';

const ID = 'a1b2c3d4e5f60718293a4b5c';
const buena = {
  id: ID, titulo: 'Constancia', tipo: 'Constancia de estudios', estudianteNombre: 'Ana',
  descripcion: 'Descripción suficiente', fechaRegistro: '2026-10-05T10:00:00.000Z', estado: 'Pendiente'
};

test('acepta una solicitud con la forma correcta', () => {
  assert.deepEqual(validarSolicitud(buena), buena);
});

test('rechaza solicitudes mal formadas con un ApiError RESPUESTA_INVALIDA', () => {
  const malas = [null, 'texto', { ...buena, id: 1 }, { ...buena, id: 'corto' }, { ...buena, id: '<script>' }, { ...buena, titulo: '' },
    { ...buena, estado: 'Inventado' }, { ...buena, fechaRegistro: 'no-es-fecha' }, { ...buena, tipo: undefined }];
  for (const m of malas) {
    assert.throws(() => validarSolicitud(m), (e) => e instanceof ApiError && e.codigo === 'RESPUESTA_INVALIDA');
  }
});

test('una lista exige que TODOS sus elementos sean válidos', () => {
  assert.equal(validarListaSolicitudes([buena, { ...buena, id: 'b1b2c3d4e5f60718293a4b5c' }]).length, 2);
  assert.throws(() => validarListaSolicitudes([buena, { ...buena, id: 'x' }]), ApiError);
  assert.throws(() => validarListaSolicitudes({ no: 'lista' }), ApiError);
});

test('validarSesion exige usuario completo, rol válido, token CSRF y vencimiento (y descarta campos extra)', () => {
  const ok = { usuario: { id: ID, nombre: 'Ana', email: 'a@b.c', rol: 'admin', passwordHash: 'no' }, csrfToken: 'x'.repeat(64), expiraEn: Date.now() + 1000 };
  assert.deepEqual(validarSesion(ok).usuario, { id: ID, nombre: 'Ana', email: 'a@b.c', rol: 'admin' });
  assert.throws(() => validarSesion({ ...ok, csrfToken: 'corto' }), ApiError);
  assert.throws(() => validarSesion({ ...ok, usuario: { ...ok.usuario, rol: 'root' } }), ApiError);
  assert.throws(() => validarSesion({ ...ok, expiraEn: 'mañana' }), ApiError);
  assert.throws(() => validarSesion({ csrfToken: ok.csrfToken }), ApiError);
  assert.throws(() => validarSesion(undefined), ApiError);
});
