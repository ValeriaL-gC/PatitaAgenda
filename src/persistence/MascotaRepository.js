import mongoose from 'mongoose';
import { crearEsquema, str, traducir } from './mongo.js';

const Mascota = mongoose.model('Mascota', crearEsquema({
  cliente: { ...str, index: true },
  nombre: str,
  especie: str,
}));

export class MascotaRepository {
  crear(datos) {
    return traducir(async () => (await Mascota.create(datos)).toObject());
  }

  buscarPorId(id) {
    return Mascota.findById(id).lean();
  }

  listarPorCliente(cliente) {
    return Mascota.find({ cliente }).lean();
  }

  crearIndices() {
    return Mascota.createIndexes();
  }
}
