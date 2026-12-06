import { exigir, texto } from './validaciones.js';

/**
 * @typedef {Object} Servicio
 * @property {string} nombre
 * @property {number} precio
 * @property {number} duracion  minutos, múltiplo de 15
 * @property {boolean} activo
 */

export function duracionValida(duracion) {
  exigir(
    Number.isInteger(duracion) && duracion > 0 && duracion % 15 === 0 && duracion <= 480,
    'Duración: múltiplo de 15 entre 15 y 480 minutos',
  );
  return duracion;
}

export function precio(valor) {
  exigir(
    typeof valor === 'number' && Number.isFinite(valor) && valor >= 0 && valor <= 100000 &&
      Math.round(valor * 100) / 100 === valor,
    'Precio inválido',
  );
  return valor;
}

// Valida y normaliza los datos de un servicio (alta o modificación).
export function validarServicio(datos) {
  const servicio = {
    nombre: texto(datos.nombre),
    precio: precio(datos.precio),
    duracion: duracionValida(datos.duracion),
    activo: datos.activo ?? true,
  };
  exigir(typeof servicio.activo === 'boolean', 'Activo inválido');
  return servicio;
}
