import { exigir, idValido, instante } from '../domain/validaciones.js';
import { clavesTurno } from '../domain/cita.js';

// Comprueba que un turno sea reservable. Lo comparten ReservarCita y ModificarCita.
export class VerificarTurno {
  constructor(horarios, citas, reloj) {
    this.horarios = horarios;
    this.citas = citas;
    this.reloj = reloj;
  }

  // ignorarCita: id de la cita que se está modificando, para que no choque consigo misma.
  async execute(mascotaId, servicio, veterinarioId, inicioIso, ignorarCita) {
    const veterinario = idValido(veterinarioId);
    const inicio = instante(inicioIso);
    const fin = new Date(+inicio + servicio.duracion * 60000);

    exigir(+inicio > this.reloj(), 'Horario pasado');
    exigir(servicio.activo, 'Servicio inactivo', 409);

    const cubiertos = await this.horarios.buscarQueCubren(veterinario, inicio, fin);
    exigir(cubiertos.length, 'Fuera de horario', 409);

    const claves = clavesTurno(mascotaId, veterinario, inicioIso, servicio.duracion);
    const conflictos = await this.citas.buscarConflictos(claves.bloquesVet, claves.bloquesMascota);
    exigir(!conflictos.some((cita) => String(cita._id) !== ignorarCita), 'Turno no disponible', 409);

    return { veterinario, inicio, fin, ...claves };
  }
}
