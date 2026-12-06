import { exigir, existente, idValido } from '../domain/validaciones.js';
import { pendiente } from '../domain/cita.js';
import { exigirRol, exigirPropia } from '../domain/usuario.js';

// CU-02 Modificar o cancelar una cita (cliente).
// "Mis citas" se consulta con ListarCitasService, definido en GestionarAgendaService.js (GET /api/citas).

export class ModificarCitaService {
  constructor(citas, servicios, verificarTurno, cola, reloj) {
    this.citas = citas;
    this.servicios = servicios;
    this.verificarTurno = verificarTurno;
    this.cola = cola;
    this.reloj = reloj;
  }

  async execute(usuario, datos, id) {
    exigirRol(usuario, 'cliente');
    return this.cola.ejecutar(async () => {
      const cita = existente(await this.citas.buscarPorId(idValido(id)));
      exigirPropia(usuario, cita);
      pendiente(cita);
      exigir(+cita.inicio > this.reloj(), 'No se puede modificar una cita ya iniciada', 409);

      // Se conservan la duración y el precio pactados al reservar.
      const servicio = existente(await this.servicios.buscarPorId(idValido(cita.servicio)));
      const turno = await this.verificarTurno.execute(
        cita.mascota,
        { ...servicio, duracion: (+cita.fin - +cita.inicio) / 60000 },
        datos.veterinario ?? cita.veterinario,
        datos.inicio,
        id,
      );

      const modificada = await this.citas.actualizar(id, turno, 'pendiente');
      exigir(modificada, 'Registro cambió o dejó de existir', 409);
      return modificada;
    });
  }
}

export class CancelarCitaService {
  constructor(citas, cola, notificarCita, reloj) {
    this.citas = citas;
    this.cola = cola;
    this.notificarCita = notificarCita;
    this.reloj = reloj;
  }

  async execute(usuario, _datos, id) {
    exigirRol(usuario, 'cliente');
    return this.cola.ejecutar(async () => {
      const cita = existente(await this.citas.buscarPorId(idValido(id)));
      exigirPropia(usuario, cita);
      pendiente(cita);
      exigir(+cita.inicio > this.reloj(), 'No se puede cancelar una cita ya iniciada', 409);

      const cancelada = await this.citas.actualizar(id, { estado: 'cancelada' }, 'pendiente');
      exigir(cancelada, 'Registro cambió o dejó de existir', 409);

      this.notificarCita.execute(cancelada, usuario.sub, 'cancelación');
      return cancelada;
    });
  }
}
