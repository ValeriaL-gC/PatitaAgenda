// Reglas de validación compartidas por todo el negocio.
export class ErrorNegocio extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function exigir(condicion, mensaje, status = 400) {
  if (!condicion) throw new ErrorNegocio(status, mensaje);
}

// Devuelve el registro o responde 404 si el repositorio no lo encontró.
export function existente(registro) {
  exigir(registro, 'Registro no encontrado', 404);
  return registro;
}

export const BLOQUE = 15 * 60_000;
export const DIA = 24 * 60 * 60_000;

export function texto(valor, maximo = 120) {
  exigir(
    typeof valor === 'string' && valor.trim().length > 0 && valor.trim().length <= maximo,
    'Texto obligatorio o demasiado largo',
  );
  return valor.trim();
}

export function idValido(valor) {
  exigir(typeof valor === 'string' && /^[a-f0-9]{24}$/i.test(valor), 'Identificador inválido');
  return valor.toLowerCase();
}

// Fecha AAAA-MM-DD interpretada a medianoche de Ecuador (UTC-5).
export function diaLocal(fecha) {
  exigir(typeof fecha === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(fecha), 'Fecha requerida: AAAA-MM-DD');
  const dia = new Date(`${fecha}T00:00:00-05:00`);
  exigir(
    Number.isFinite(+dia) && new Date(+dia - 5 * 3600000).toISOString().slice(0, 10) === fecha,
    'Fecha inválida',
  );
  return dia;
}

// Fecha y hora ISO 8601 con zona, alineada a bloques de 15 minutos.
export function instante(valor) {
  exigir(
    typeof valor === 'string' &&
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?(?:Z|[+-]\d{2}:\d{2})$/.test(valor),
    'Fecha y hora ISO 8601 con zona requerida',
  );
  diaLocal(valor.slice(0, 10));
  exigir(
    Number(valor.slice(11, 13)) < 24 && Number(valor.slice(14, 16)) < 60 && Number(valor.slice(17, 19)) < 60,
    'Hora inválida',
  );
  const tiempo = Date.parse(valor);
  exigir(Number.isFinite(tiempo) && tiempo % BLOQUE === 0, 'Hora inválida o no alineada a 15 minutos');
  return new Date(tiempo);
}
