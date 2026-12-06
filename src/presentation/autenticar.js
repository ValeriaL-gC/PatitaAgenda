import jwt from 'jsonwebtoken';
import { ErrorNegocio, idValido } from '../domain/validaciones.js';
import { ROLES } from '../domain/usuario.js';

// Verifica el token Bearer y deja {sub, rol} en request.usuario.
// Un token firmado con un rol que no sea uno de los cuatro definidos se rechaza con 401.
export function crearAutenticar(secretoJwt) {
  return (request, _response, next) => {
    let usuario;
    try {
      const cabecera = request.headers.authorization;
      if (!cabecera?.startsWith('Bearer ')) throw new Error('Sin token');
      usuario = jwt.verify(cabecera.slice(7), secretoJwt, { algorithms: ['HS256'], issuer: 'patitaagenda' });
      idValido(usuario.sub);
      if (!ROLES.includes(usuario.rol)) throw new Error('Rol inválido');
    } catch {
      next(new ErrorNegocio(401, 'Token inválido o ausente'));
      return;
    }
    request.usuario = usuario;
    next();
  };
}
