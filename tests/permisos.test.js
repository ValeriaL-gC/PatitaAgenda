import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import { ROLES } from '../src/domain/usuario.js';
import { memoria } from './memory.js';

// Matriz de permisos por HTTP: rol × endpoint (autorización, no reglas de negocio).
// Rol permitido → la solicitud pasa la autorización (la respuesta no es 401 ni 403; puede ser 400 o 404 por los datos).
// Rol no permitido → 403. Sin token o con token inválido → 401.
const secretoJwt = 'secreto-de-pruebas-con-mas-de-32-caracteres';
const ID = 'a'.repeat(24);

const MATRIZ = [
  ['POST', '/api/mascotas', ['cliente']],
  ['GET', '/api/mascotas', ['cliente']],
  ['GET', '/api/servicios', ROLES],
  ['POST', '/api/servicios', ['administrador']],
  ['PATCH', `/api/servicios/${ID}`, ['administrador']],
  ['GET', '/api/veterinarios', ROLES],
  ['GET', '/api/horarios', ['administrador', 'personal']],
  ['POST', '/api/horarios', ['administrador']],
  ['PATCH', `/api/horarios/${ID}`, ['administrador']],
  ['GET', '/api/disponibilidad', ['cliente']],
  ['POST', '/api/citas', ['cliente']],
  ['GET', '/api/citas', ['cliente', 'personal', 'administrador']],
  ['PATCH', `/api/citas/${ID}`, ['cliente']],
  ['PATCH', `/api/citas/${ID}/cancelar`, ['cliente']],
  ['PATCH', `/api/citas/${ID}/atender`, ['personal']],
  ['GET', '/api/reportes', ['propietario']],
];

const firmar = (rol, opciones = {}, secreto = secretoJwt) => jwt.sign({ sub: ID, rol }, secreto, {
  algorithm: 'HS256',
  issuer: 'patitaagenda',
  expiresIn: '1h',
  ...opciones,
});

async function iniciar() {
  const repos = memoria();
  const notificador = { async enviar() { return { estado: 'simulada', error: '' }; } };
  const app = createApp(repos, notificador, { secretoJwt, reloj: () => Date.parse('2030-01-01T12:00:00Z') });
  const servidor = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => servidor.once('listening', resolve));
  const base = `http://127.0.0.1:${servidor.address().port}`;
  const llamar = async (metodo, ruta, token, cuerpo) => {
    const respuesta = await fetch(base + ruta, {
      method: metodo,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(metodo !== 'GET' ? { body: JSON.stringify(cuerpo ?? {}) } : {}),
    });
    return { status: respuesta.status, body: await respuesta.json() };
  };
  const cerrar = () => new Promise((resolve) => servidor.close(resolve));
  return { repos, llamar, cerrar };
}

test('matriz de permisos: cada rol solo accede a los endpoints que le corresponden', async () => {
  const s = await iniciar();
  try {
    for (const [metodo, ruta, permitidos] of MATRIZ) {
      for (const rol of ROLES) {
        const { status } = await s.llamar(metodo, ruta, firmar(rol));
        if (permitidos.includes(rol)) {
          assert.ok(![401, 403].includes(status), `${rol} debe poder usar ${metodo} ${ruta} (respondió ${status})`);
        } else {
          assert.equal(status, 403, `${rol} no debe usar ${metodo} ${ruta} (respondió ${status})`);
        }
      }
    }
  } finally { await s.cerrar(); }
});

test('matriz de permisos: sin token o con token inválido todo endpoint protegido responde 401', async () => {
  const s = await iniciar();
  try {
    const invalidos = {
      'sin token': undefined,
      'token mal formado': 'no-es-un-jwt',
      'firmado con otro secreto': firmar('administrador', {}, 'otro-secreto-distinto-de-32-caracteres-o-mas'),
      'caducado': firmar('administrador', { expiresIn: -10 }),
      'emisor distinto': firmar('administrador', { issuer: 'otro' }),
      'rol inexistente': firmar('superusuario'),
      'sin rol': jwt.sign({ sub: ID }, secretoJwt, { algorithm: 'HS256', issuer: 'patitaagenda', expiresIn: '1h' }),
    };
    for (const [metodo, ruta] of MATRIZ) {
      for (const [caso, token] of Object.entries(invalidos)) {
        const { status } = await s.llamar(metodo, ruta, token);
        assert.equal(status, 401, `${caso}: ${metodo} ${ruta} respondió ${status}`);
      }
    }
  } finally { await s.cerrar(); }
});

test('endpoints públicos: registro, login y health no exigen token', async () => {
  const s = await iniciar();
  try {
    assert.equal((await s.llamar('GET', '/health')).status, 200);
    assert.equal((await s.llamar('POST', '/api/auth/registro', undefined, {})).status, 400);
    assert.equal((await s.llamar('POST', '/api/auth/login', undefined, {})).status, 400);
  } finally { await s.cerrar(); }
});

test('login: correo inexistente y contraseña incorrecta responden igual (401 Credenciales inválidas)', async () => {
  const s = await iniciar();
  try {
    await s.repos.usuarios.crear({ nombre: 'cliente', email: 'cliente@test.local', rol: 'cliente', hash: await bcrypt.hash('Patita123!', 4) });
    const incorrecta = await s.llamar('POST', '/api/auth/login', undefined, { email: 'cliente@test.local', password: 'incorrecta' });
    const inexistente = await s.llamar('POST', '/api/auth/login', undefined, { email: 'nadie@test.local', password: 'Patita123!' });
    assert.deepEqual(incorrecta, inexistente);
    assert.deepEqual([incorrecta.status, incorrecta.body.error], [401, 'Credenciales inválidas']);
    assert.equal((await s.llamar('POST', '/api/auth/login', undefined, { email: 'cliente@test.local', password: 'Patita123!' })).status, 200);
  } finally { await s.cerrar(); }
});
