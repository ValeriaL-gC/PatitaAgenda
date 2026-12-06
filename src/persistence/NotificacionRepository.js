import mongoose from 'mongoose';
import { crearEsquema, str, traducir } from './mongo.js';

const Notificacion = mongoose.model('Notificacion', crearEsquema({
  cita: str,
  email: str,
  evento: str,
  estado: str,
  error: String,
}));

export class NotificacionRepository {
  crear(datos) {
    return traducir(async () => (await Notificacion.create(datos)).toObject());
  }

  crearIndices() {
    return Notificacion.createIndexes();
  }
}
