import { existente, idValido } from '../domain/validaciones.js';
import { exigirRol, exigirPropia } from '../domain/usuario.js';

// CU-01 Reservar una cita veterinaria.
// Comparte VerificarTurno, ColaSerial y NotificarCitaService con CU-02 (archivos propios de esta carpeta).

export class ReservarCitaService {
  constructor(mascotas, servicios, citas, verificarTurno, cola, notificarCita) {
    this.mascotas = mascotas;
    this.servicios = servicios;
    this.citas = citas;
    this.verificarTurno = verificarTurno;
    this.cola = cola;
    this.notificarCita = notificarCita;
  }

  async execute(usuario, datos) {
    exigirRol(usuario, 'cliente');
    return this.cola.ejecutar(async () => {
      const mascota = existente(await this.mascotas.buscarPorId(idValido(datos.mascota)));
      exigirPropia(usuario, mascota);
      const servicio = existente(await this.servicios.buscarPorId(idValido(datos.servicio)));

      const turno = await this.verificarTurno.execute(String(mascota._id), servicio, datos.veterinario, datos.inicio);
      const cita = await this.citas.crear({
        ...turno,
        cliente: usuario.sub,
        mascota: String(mascota._id),
        servicio: String(servicio._id),
        nombreServicio: servicio.nombre,
        precio: servicio.precio,
        estado: 'pendiente',
      });

      this.notificarCita.execute(cita, usuario.sub, 'reserva');
      return cita;
    });
  }
}
