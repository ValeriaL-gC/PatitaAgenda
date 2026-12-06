import mongoose from 'mongoose';
import { crearEsquema, str, fecha, traducir } from './mongo.js';

const OCUPADAS = { $in: ['pendiente', 'atendida'] };

const Cita = mongoose.model('Cita', crearEsquema({
  cliente: str,
  mascota: str,
  servicio: str,
  nombreServicio: str,
  veterinario: str,
  inicio: fecha,
  fin: fecha,
  precio: { type: Number, required: true, min: 0 },
  estado: { ...str, enum: ['pendiente', 'atendida', 'cancelada'] },
  bloquesVet: { type: [String], required: true },
  bloquesMascota: { type: [String], required: true },
  atendidaEn: Date,
  demo: { type: Boolean, default: false },
}));
Cita.schema.index({ cliente: 1, inicio: 1 });
Cita.schema.index({ veterinario: 1, inicio: 1 });
Cita.schema.index({ estado: 1, inicio: 1 });
// Un índice multikey por cada arreglo: MongoDB comprueba cada bloque de cada cita.
// Se excluyen las canceladas, que liberan el turno sin borrar el historial.
for (const campo of ['bloquesVet', 'bloquesMascota']) {
  Cita.schema.index({ [campo]: 1 }, { unique: true, partialFilterExpression: { estado: OCUPADAS } });
}

export class CitaRepository {
  crear(datos) {
    return traducir(async () => (await Cita.create(datos)).toObject());
  }

  buscarPorId(id) {
    return Cita.findById(id).lean();
  }

  // Citas pendientes o atendidas que usan alguno de los bloques indicados.
  buscarConflictos(bloquesVet, bloquesMascota) {
    return Cita.find({
      estado: OCUPADAS,
      $or: [{ bloquesVet: { $in: bloquesVet } }, { bloquesMascota: { $in: bloquesMascota } }],
    }).lean();
  }

  // Citas pendientes o atendidas que se solapan con (inicio, fin).
  buscarOcupadasEntre(inicio, fin) {
    return Cita.find({ estado: OCUPADAS, inicio: { $lt: fin }, fin: { $gt: inicio } }).lean();
  }

  // Citas pendientes del veterinario dentro de [inicio, fin].
  buscarPendientesDentro(veterinario, inicio, fin) {
    return Cita.find({ veterinario, estado: 'pendiente', inicio: { $gte: inicio }, fin: { $lte: fin } }).lean();
  }

  // desde es inclusivo y hasta exclusivo; todos los filtros son opcionales.
  listar({ cliente, veterinario, desde, hasta } = {}) {
    const filtro = {};
    if (cliente) filtro.cliente = cliente;
    if (veterinario) filtro.veterinario = veterinario;
    if (desde || hasta) filtro.inicio = { ...(desde && { $gte: desde }), ...(hasta && { $lt: hasta }) };
    return Cita.find(filtro).sort({ inicio: 1 }).lean();
  }

  listarAtendidas({ desde, hasta } = {}) {
    const filtro = { estado: 'atendida' };
    if (desde || hasta) filtro.inicio = { ...(desde && { $gte: desde }), ...(hasta && { $lt: hasta }) };
    return Cita.find(filtro).lean();
  }

  // Cambia la cita solo si sigue en estadoActual (si se indica). Devuelve null si no coincide.
  actualizar(id, datos, estadoActual) {
    const filtro = { _id: id };
    if (estadoActual) filtro.estado = estadoActual;
    return traducir(() => Cita.findOneAndUpdate(filtro, { $set: datos }, { new: true, runValidators: true }).lean());
  }

  crearIndices() {
    return Cita.createIndexes();
  }
}
