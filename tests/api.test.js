import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import { memoria } from './memory.js';

// Pruebas HTTP de extremo a extremo (rutas → controladores → servicios → repositorios en memoria).
const secretoJwt = 'secreto-de-pruebas-con-mas-de-32-caracteres';
const fecha = '2030-01-02';
const hora = (h) => `${fecha}T${h}:00-05:00`;

async function iniciar() {
  const repos = memoria();
  const correos = [];
  const notificador = { async enviar(mensaje) { correos.push(mensaje); return { estado: 'simulada', error: '' }; } };
  const app = createApp(repos, notificador, { secretoJwt, reloj: () => Date.parse('2030-01-01T12:00:00Z') });
  const servidor = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => servidor.once('listening', resolve));
  const base = `http://127.0.0.1:${servidor.address().port}`;
  const hash = await bcrypt.hash('Patita123!', 4);
  const crear = (rol) => repos.usuarios.crear({ nombre: rol, email: `${rol}@test.local`, rol, hash });
  const usuarios = { administrador: await crear('administrador'), personal: await crear('personal'), cliente: await crear('cliente'), propietario: await crear('propietario') };
  const llamar = async (metodo, ruta, cuerpo, token) => {
    const respuesta = await fetch(base + ruta, {
      method: metodo,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(cuerpo !== undefined ? { body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo) } : {}),
    });
    return { status: respuesta.status, body: await respuesta.json() };
  };
  const entrar = async (rol) => (await llamar('POST', '/api/auth/login', { email: `${rol}@test.local`, password: 'Patita123!' })).body.token;
  const cerrar = () => new Promise((resolve) => servidor.close(resolve));
  return { app, repos, correos, usuarios, llamar, entrar, cerrar };
}

test('health responde ok y la ruta inexistente responde 404', async () => {
  const s = await iniciar();
  try {
    assert.deepEqual(await s.llamar('GET', '/health'), { status: 200, body: { status: 'ok', mongo: 'conectado' } });
    assert.equal((await s.llamar('GET', '/api/no-existe')).status, 404);
  } finally { await s.cerrar(); }
});

test('flujo CU-04 → CU-01 → CU-02 → CU-03 → reporte por HTTP', async () => {
  const s = await iniciar();
  try {
    const admin = await s.entrar('administrador'), cliente = await s.entrar('cliente'), vet = await s.entrar('personal'), dueno = await s.entrar('propietario');
    const servicio = await s.llamar('POST', '/api/servicios', { nombre: 'Consulta', precio: 25, duracion: 30 }, admin);
    assert.equal(servicio.status, 201);
    const horario = await s.llamar('POST', '/api/horarios', { veterinario: String(s.usuarios.personal._id), inicio: hora('09:00'), fin: hora('17:00') }, admin);
    assert.equal(horario.status, 201);
    const mascota = await s.llamar('POST', '/api/mascotas', { nombre: 'Luna', especie: 'perro' }, cliente);
    assert.equal(mascota.status, 201);

    const libres = await s.llamar('GET', `/api/disponibilidad?fecha=${fecha}&servicio=${servicio.body._id}&mascota=${mascota.body._id}`, undefined, cliente);
    assert.equal(libres.status, 200);
    assert(libres.body.some((x) => x.inicio === new Date(hora('09:00')).toISOString()));

    const datos = { mascota: mascota.body._id, servicio: servicio.body._id, veterinario: String(s.usuarios.personal._id), inicio: hora('09:00') };
    const cita = await s.llamar('POST', '/api/citas', datos, cliente);
    assert.equal(cita.status, 201);
    assert.equal(cita.body.estado, 'pendiente');
    assert.equal(cita.body.precio, 25);
    assert.equal((await s.llamar('POST', '/api/citas', datos, cliente)).status, 409);
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(s.correos.length, 1);

    const movida = await s.llamar('PATCH', `/api/citas/${cita.body._id}`, { inicio: hora('10:00') }, cliente);
    assert.equal(movida.status, 200);
    assert.equal(new Date(movida.body.inicio).toISOString(), new Date(hora('10:00')).toISOString());
    assert.equal((await s.llamar('GET', `/api/citas?fecha=${fecha}`, undefined, vet)).body.length, 1);

    const otra = await s.llamar('POST', '/api/citas', { ...datos, inicio: hora('11:00') }, cliente);
    const cancelada = await s.llamar('PATCH', `/api/citas/${otra.body._id}/cancelar`, {}, cliente);
    assert.equal(cancelada.body.estado, 'cancelada');
    assert.equal((await s.llamar('PATCH', `/api/citas/${otra.body._id}/cancelar`, {}, cliente)).status, 409);
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(s.correos.length, 3); // reserva, reserva y cancelación; la modificación no notifica
    assert.deepEqual(s.correos.map((c) => c.asunto).slice(-1), ['PatitaAgenda - Cita cancelada']);

    // Atender requiere que la cita ya haya iniciado: el reloj de esta app está antes de la fecha.
    assert.equal((await s.llamar('PATCH', `/api/citas/${cita.body._id}/atender`, {}, vet)).status, 409);
    assert.equal((await s.llamar('GET', '/api/reportes', undefined, dueno)).body.totalAtendidas, 0);
  } finally { await s.cerrar(); }
});

test('errores HTTP: 401, 403, 400 y JSON inválido', async () => {
  const s = await iniciar();
  try {
    const cliente = await s.entrar('cliente');
    assert.equal((await s.llamar('GET', '/api/mascotas')).status, 401);
    assert.equal((await s.llamar('GET', '/api/mascotas', undefined, 'token-falso')).status, 401);
    assert.equal((await s.llamar('POST', '/api/auth/login', { email: 'cliente@test.local', password: 'incorrecta' })).status, 401);
    assert.equal((await s.llamar('POST', '/api/servicios', { nombre: 'X', precio: 1, duracion: 30 }, cliente)).status, 403);
    assert.equal((await s.llamar('GET', '/api/reportes', undefined, cliente)).status, 403);
    assert.equal((await s.llamar('POST', '/api/mascotas', { especie: 'perro' }, cliente)).status, 400);
    assert.equal((await s.llamar('GET', '/api/citas?fecha=2030-02-30', undefined, cliente)).status, 400);
    assert.equal((await s.llamar('GET', '/api/citas?fecha=a&fecha=b', undefined, cliente)).status, 400);
    assert.equal((await s.llamar('PATCH', '/api/citas/xyz/cancelar', {}, cliente)).status, 400);
    const roto = await s.llamar('POST', '/api/auth/registro', '{"nombre":', undefined);
    assert.deepEqual([roto.status, roto.body.error], [400, 'JSON inválido']);
    const nuevo = await s.llamar('POST', '/api/auth/registro', { nombre: 'Ana', email: 'ana@test.local', password: 'Patita123!', rol: 'administrador' });
    assert.deepEqual([nuevo.status, nuevo.body.rol], [201, 'cliente']);
  } finally { await s.cerrar(); }
});

test('el contrato docs/openapi.yaml coincide con las rutas registradas', async () => {
  const s = await iniciar();
  try {
    const yaml = readFileSync(new URL('../docs/openapi.yaml', import.meta.url), 'utf8').replace(/\r/g, '');
    const documentadas = new Set();
    let ruta = null;
    for (const linea of yaml.split('\n')) {
      const r = linea.match(/^  (\/\S+):\s*$/);
      if (r) ruta = r[1];
      const m = linea.match(/^    (get|post|put|patch|delete):\s*$/);
      if (m && ruta) documentadas.add(`${m[1]} ${ruta.replace(/\{(\w+)\}/g, ':$1')}`);
    }
    const registradas = new Set();
    for (const capa of s.app._router.stack) {
      if (capa.name === 'router') {
        for (const r of capa.handle.stack) {
          for (const metodo of Object.keys(r.route.methods)) registradas.add(`${metodo} /api${r.route.path}`);
        }
      } else if (capa.route) {
        for (const metodo of Object.keys(capa.route.methods)) registradas.add(`${metodo} ${capa.route.path}`);
      }
    }
    assert.deepEqual([...documentadas].sort(), [...registradas].sort());
  } finally { await s.cerrar(); }
});
