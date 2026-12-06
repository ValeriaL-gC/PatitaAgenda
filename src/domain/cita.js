import { exigir, instante, BLOQUE } from './validaciones.js';
import { duracionValida } from './servicio.js';

/**
 * Estados: 'pendiente' | 'atendida' | 'cancelada'.
 * Una cita ocupa bloques de 15 minutos del veterinario y de la mascota.
 *
 * @typedef {Object} Cita
 * @property {string} cliente
 * @property {string} mascota
 * @property {string} servicio
 * @property {string} nombreServicio
 * @property {string} veterinario
 * @property {Date} inicio
 * @property {Date} fin
 * @property {number} precio  precio pactado al reservar
 * @property {string} estado
 * @property {string[]} bloquesVet
 * @property {string[]} bloquesMascota
 */

// Solo una cita pendiente puede modificarse, cancelarse o atenderse.
export function pendiente(cita) {
  exigir(cita.estado === 'pendiente', 'La cita ya no puede modificarse', 409);
}

export function bloques(inicio, duracion) {
  const tiempo = +instante(inicio);
  duracionValida(duracion);
  return Array.from({ length: duracion / 15 }, (_, i) => new Date(tiempo + i * BLOQUE).toISOString());
}

export function clavesTurno(mascota, veterinario, inicio, duracion) {
  const lista = bloques(inicio, duracion);
  return {
    bloquesVet: lista.map((bloque) => `${veterinario}|${bloque}`),
    bloquesMascota: mascota ? lista.map((bloque) => `${mascota}|${bloque}`) : [],
  };
}
