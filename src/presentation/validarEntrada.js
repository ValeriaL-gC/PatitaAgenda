import { ErrorNegocio, idValido } from '../domain/validaciones.js';

// Deja en request.datos el cuerpo (o la query en GET) y en request.id el parámetro :id validado.
export function validarEntrada(request, _response, next) {
  const esConsulta = request.method === 'GET';
  const datos = esConsulta ? request.query : request.body ?? {};
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
    next(new ErrorNegocio(400, 'Se requiere un objeto JSON'));
    return;
  }
  if (esConsulta && Object.values(datos).some((valor) => typeof valor !== 'string')) {
    next(new ErrorNegocio(400, 'Parámetros de consulta inválidos'));
    return;
  }
  try {
    request.id = request.params.id ? idValido(request.params.id) : undefined;
  } catch (error) {
    next(error);
    return;
  }
  request.datos = datos;
  next();
}
