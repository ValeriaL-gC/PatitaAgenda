import mongoose from 'mongoose';
import { crearEsquema, str, fecha, traducir } from './mongo.js';

const Horario = mongoose.model('Horario', crearEsquema({
  veterinario: str,
  inicio: fecha,
  fin: fecha,
}));
Horario.schema.index({ veterinario: 1, inicio: 1, fin: 1 });

export class HorarioRepository {
  crear(datos) {
    return traducir(async () => (await Horario.create(datos)).toObject());
  }

  buscarPorId(id) {
    return Horario.findById(id).lean();
  }

  listar({ veterinario } = {}) {
    return Horario.find(veterinario ? { veterinario } : {}).lean();
  }

  // Horarios del veterinario que contienen completamente [inicio, fin].
  buscarQueCubren(veterinario, inicio, fin) {
    return Horario.find({ veterinario, inicio: { $lte: inicio }, fin: { $gte: fin } }).lean();
  }

  // Horarios que se solapan con (inicio, fin); del veterinario indicado o de todos.
  buscarSolapados(inicio, fin, veterinario) {
    const filtro = { inicio: { $lt: fin }, fin: { $gt: inicio } };
    if (veterinario) filtro.veterinario = veterinario;
    return Horario.find(filtro).lean();
  }

  actualizar(id, datos) {
    return traducir(() => Horario.findOneAndUpdate({ _id: id }, { $set: datos }, { new: true, runValidators: true }).lean());
  }

  crearIndices() {
    return Horario.createIndexes();
  }
}
