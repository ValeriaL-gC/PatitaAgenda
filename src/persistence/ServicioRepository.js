import mongoose from 'mongoose';
import { crearEsquema, str, traducir } from './mongo.js';

const Servicio = mongoose.model('Servicio', crearEsquema({
  nombre: str,
  precio: { type: Number, required: true, min: 0 },
  duracion: { type: Number, required: true },
  activo: { type: Boolean, required: true },
}));

export class ServicioRepository {
  crear(datos) {
    return traducir(async () => (await Servicio.create(datos)).toObject());
  }

  buscarPorId(id) {
    return Servicio.findById(id).lean();
  }

  listar({ soloActivos }) {
    return Servicio.find(soloActivos ? { activo: true } : {}).lean();
  }

  // Devuelve null si el servicio dejó de existir.
  actualizar(id, datos) {
    return traducir(() => Servicio.findOneAndUpdate({ _id: id }, { $set: datos }, { new: true, runValidators: true }).lean());
  }

  crearIndices() {
    return Servicio.createIndexes();
  }
}
