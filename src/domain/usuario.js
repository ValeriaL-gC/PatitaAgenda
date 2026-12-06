import { exigir, texto } from './validaciones.js';

// Únicos roles válidos del sistema. Un token con otro rol se rechaza en la autenticación.
export const ROLES = ['cliente', 'personal', 'administrador', 'propietario'];

/**
 * Roles: ver ROLES.
 *
 * @typedef {Object} Usuario
 * @property {string} nombre
 * @property {string} email
 * @property {string} hash
 * @property {string} rol
 */

export function exigirRol(usuario, ...roles) {
  exigir(usuario && roles.includes(usuario.rol), 'Acceso denegado', 403);
}

// El registro (mascota o cita) debe pertenecer al cliente autenticado.
export function exigirPropia(usuario, registro) {
  exigir(registro.cliente === usuario.sub, 'Acceso denegado', 403);
}

export function contraseñaValida(password) {
  return typeof password === 'string' && Buffer.byteLength(password) <= 72;
}

export function validarRegistro(datos) {
  const email = texto(datos.email, 254).toLowerCase();
  exigir(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), 'Correo inválido');
  exigir(
    typeof datos.password === 'string' && datos.password.length >= 8 && Buffer.byteLength(datos.password) <= 72,
    'Contraseña: mínimo 8 caracteres y máximo 72 bytes',
  );
  return { nombre: texto(datos.nombre), email };
}
