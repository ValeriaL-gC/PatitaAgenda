import mongoose from 'mongoose';
import { crearEsquema, str, traducir } from './mongo.js';
import { ROLES } from '../domain/usuario.js';

const Usuario = mongoose.model('Usuario', crearEsquema({
  nombre: str,
  email: { ...str, unique: true },
  hash: str,
  rol: { ...str, enum: ROLES },
}));

export class UsuarioRepository {
  crear(datos) {
    return traducir(async () => (await Usuario.create(datos)).toObject());
  }

  buscarPorId(id) {
    return Usuario.findById(id).lean();
  }

  buscarPorEmail(email) {
    return Usuario.findOne({ email }).lean();
  }

  listarPersonal() {
    return Usuario.find({ rol: 'personal' }).lean();
  }

  crearIndices() {
    return Usuario.createIndexes();
  }
}
