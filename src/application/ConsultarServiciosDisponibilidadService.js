import { exigir, existente, idValido, diaLocal, DIA, BLOQUE } from '../domain/validaciones.js';
import { clavesTurno } from '../domain/cita.js';
import { exigirRol, exigirPropia } from '../domain/usuario.js';

// CU-08 Consultar servicios, veterinarios y disponibilidad.

export class ListarServiciosService {
  constructor(servicios) {
    this.servicios = servicios;
  }

  // El administrador ve todos; los demás solo los servicios activos.
  execute(usuario) {
    return this.servicios.listar({ soloActivos: usuario.rol !== 'administrador' });
  }
}

export class ListarVeterinariosService {
  constructor(usuarios) {
    this.usuarios = usuarios;
  }

  async execute() {
    const personal = await this.usuarios.listarPersonal();
    return personal.map((usuario) => ({ id: String(usuario._id), nombre: usuario.nombre }));
  }
}

export class ConsultarDisponibilidadService {
  constructor(servicios, mascotas, horarios, citas, reloj) {
    this.servicios = servicios;
    this.mascotas = mascotas;
    this.horarios = horarios;
    this.citas = citas;
    this.reloj = reloj;
  }

  async execute(usuario, datos) {
    exigirRol(usuario, 'cliente');
    const servicio = existente(await this.servicios.buscarPorId(idValido(datos.servicio)));
    exigir(servicio.activo, 'Servicio inactivo', 409);
    const mascota = datos.mascota ? existente(await this.mascotas.buscarPorId(idValido(datos.mascota))) : null;
    if (mascota) exigirPropia(usuario, mascota);

    const inicioDia = diaLocal(datos.fecha);
    const finDia = new Date(+inicioDia + DIA);
    const horarios = await this.horarios.buscarSolapados(inicioDia, finDia);
    const citas = await this.citas.buscarOcupadasEntre(inicioDia, finDia);
    const bloquesVet = new Set(citas.flatMap((cita) => cita.bloquesVet));
    const bloquesMascota = new Set(citas.flatMap((cita) => cita.bloquesMascota));

    const duracion = servicio.duracion * 60000;
    const disponibles = new Map();
    for (const horario of horarios) {
      const desde = Math.max(+inicioDia, +horario.inicio);
      const hasta = Math.min(+finDia, +horario.fin);
      for (let t = desde; t + duracion <= hasta; t += BLOQUE) {
        if (t <= this.reloj()) continue;
        const inicio = new Date(t).toISOString();
        const claves = clavesTurno(mascota ? String(mascota._id) : null, horario.veterinario, inicio, servicio.duracion);
        if (claves.bloquesVet.some((b) => bloquesVet.has(b)) || claves.bloquesMascota.some((b) => bloquesMascota.has(b))) continue;
        disponibles.set(`${horario.veterinario}|${inicio}`, {
          veterinario: horario.veterinario,
          inicio,
          fin: new Date(t + duracion).toISOString(),
        });
      }
    }
    return [...disponibles.values()].sort(
      (a, b) => a.inicio.localeCompare(b.inicio) || a.veterinario.localeCompare(b.veterinario),
    );
  }
}
