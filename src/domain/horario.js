import { exigir, instante, DIA } from './validaciones.js';

/**
 * @typedef {Object} Horario
 * @property {string} veterinario
 * @property {Date} inicio
 * @property {Date} fin
 */

export function intervalo(inicio, fin) {
  const desde = instante(inicio);
  const hasta = instante(fin);
  exigir(+hasta > +desde && +hasta - +desde <= DIA, 'El horario debe durar entre 15 minutos y 24 horas');
  return { inicio: desde, fin: hasta };
}
