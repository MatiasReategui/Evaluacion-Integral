import { test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';

// Prueba los esquemas de MongoDB (Mongoose) SIN necesitar una base de datos conectada.
const { modelos } = await import('../src/data/mongo.js');
const validar = async (doc) => { try { await doc.validate(); return undefined; } catch (e) { return e; } };

test('esquema Solicitud: acepta un documento válido y aplica valores por defecto', async () => {
  const doc = new modelos.Solicitud({ titulo: 'Constancia de estudios', tipo: 'Constancia de estudios', estudianteNombre: 'Ana Pérez', descripcion: 'Necesito mi constancia de estudios.' });
  assert.equal((await validar(doc)), undefined);
  assert.equal(doc.estado, 'Pendiente');
  assert.ok(doc.fechaRegistro instanceof Date);
});

test('esquema Solicitud: rechaza tipo/estado fuera del catálogo y textos fuera de rango', async () => {
  const doc = new modelos.Solicitud({ titulo: 'ab', tipo: 'Inventado', estudianteNombre: 'A', descripcion: 'corta', estado: 'Otro' });
  const err = (await validar(doc));
  for (const campo of ['titulo', 'tipo', 'estudianteNombre', 'descripcion', 'estado']) assert.ok(err.errors[campo], `debería fallar ${campo}`);
});

test('esquema Solicitud: descarta campos desconocidos (strict)', async () => {
  const doc = new modelos.Solicitud({ titulo: 'Constancia de estudios', tipo: 'Constancia de estudios', estudianteNombre: 'Ana Pérez', descripcion: 'Necesito mi constancia de estudios.', esAdmin: true });
  assert.equal(doc.toObject().esAdmin, undefined);
});

test('toJSON expone id string y oculta _id/__v', async () => {
  const doc = new modelos.Solicitud({ _id: new mongoose.Types.ObjectId(), titulo: 'Constancia de estudios', tipo: 'Constancia de estudios', estudianteNombre: 'Ana Pérez', descripcion: 'Necesito mi constancia de estudios.' });
  const j = doc.toJSON();
  assert.match(j.id, /^[a-f0-9]{24}$/);
  assert.equal(j._id, undefined);
  assert.equal(j.__v, undefined);
  assert.equal(typeof j.fechaRegistro, 'string');
});

test('esquema Usuario: normaliza el email y valida el rol', async () => {
  const ok = new modelos.Usuario({ nombre: 'Admin', email: '  ADMIN@Example.COM ', passwordHash: 'x', rol: 'admin' });
  assert.equal((await validar(ok)), undefined);
  assert.equal(ok.email, 'admin@example.com');
  const mal = new modelos.Usuario({ nombre: 'X', email: 'x@x.com', passwordHash: 'x', rol: 'root' });
  assert.ok((await validar(mal)).errors.rol);
});
