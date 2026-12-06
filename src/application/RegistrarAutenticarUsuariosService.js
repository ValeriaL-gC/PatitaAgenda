import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { validarRegistro, contraseñaValida } from '../domain/usuario.js';
import { exigir, texto } from '../domain/validaciones.js';

// CU-06 Registrar y autenticar usuarios.

export class RegistrarClienteService {
  constructor(usuarios) {
    this.usuarios = usuarios;
  }

  // El rol siempre es 'cliente': el cuerpo no puede elegirlo.
  async execute(_usuario, datos) {
    const { nombre, email } = validarRegistro(datos);
    const hash = await bcrypt.hash(datos.password, 10);
    const creado = await this.usuarios.crear({ nombre, email, hash, rol: 'cliente' });
    return { id: String(creado._id), email, rol: creado.rol };
  }
}

// Hash ficticio con el mismo costo que los reales: si el correo no existe se compara contra él,
// para que el tiempo de respuesta no revele qué correos están registrados.
const HASH_FICTICIO = bcrypt.hashSync(randomUUID(), 10);

export class IniciarSesionService {
  constructor(usuarios, secretoJwt) {
    this.usuarios = usuarios;
    this.secretoJwt = secretoJwt;
  }

  async execute(_usuario, datos) {
    const email = texto(datos.email, 254).toLowerCase();
    const usuario = await this.usuarios.buscarPorEmail(email);
    const correcta = contraseñaValida(datos.password)
      && await bcrypt.compare(datos.password, usuario?.hash ?? HASH_FICTICIO);
    exigir(usuario && correcta, 'Credenciales inválidas', 401);
    const token = jwt.sign({ sub: String(usuario._id), rol: usuario.rol }, this.secretoJwt, {
      algorithm: 'HS256',
      expiresIn: '8h',
      issuer: 'patitaagenda',
    });
    return { token, id: String(usuario._id), rol: usuario.rol };
  }
}
