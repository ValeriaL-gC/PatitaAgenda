import { validarServicio } from '../domain/servicio.js';
import { exigirRol } from '../domain/usuario.js';
import { exigir, existente, idValido } from '../domain/validaciones.js';
import { intervalo } from '../domain/horario.js';

// CU-04 Administrar servicios y horarios (administrador; el personal consulta sus horarios).
// La consulta de servicios (GET /api/servicios) pertenece a CU-08.

export class CrearServicioService {
  constructor(servicios, cola) {
    this.servicios = servicios;
    this.cola = cola;
  }

  async execute(usuario, datos) {
    exigirRol(usuario, 'administrador');
    return this.cola.ejecutar(() => this.servicios.crear(validarServicio(datos)));
  }
}

export class ActualizarServicioService {
  constructor(servicios, cola) {
    this.servicios = servicios;
    this.cola = cola;
  }

  async execute(usuario, datos, id) {
    exigirRol(usuario, 'administrador');
    return this.cola.ejecutar(async () => {
      const actual = existente(await this.servicios.buscarPorId(idValido(id)));
      const actualizado = await this.servicios.actualizar(id, validarServicio({ ...actual, ...datos }));
      exigir(actualizado, 'Registro cambió o dejó de existir', 409);
      return actualizado;
    });
  }
}

// Validaciones comunes al alta y a la modificación de un horario (CU-04).
export class VerificarHorario {
  constructor(usuarios, horarios, reloj) {
    this.usuarios = usuarios;
    this.horarios = horarios;
    this.reloj = reloj;
  }

  // ignorarHorario: id del horario que se está modificando.
  async execute(veterinarioId, inicioIso, finIso, ignorarHorario) {
    const veterinario = idValido(veterinarioId);
    const usuario = await this.usuarios.buscarPorId(veterinario);
    exigir(usuario, 'Registro no encontrado', 404);
    exigir(usuario.rol === 'personal', 'Veterinario inválido');

    const { inicio, fin } = intervalo(inicioIso, finIso);
    exigir(+fin > this.reloj(), 'Horario ya finalizado');

    const solapados = await this.horarios.buscarSolapados(inicio, fin, veterinario);
    exigir(!solapados.some((horario) => String(horario._id) !== ignorarHorario), 'Horario solapado con otro existente', 409);

    return { veterinario, inicio, fin };
  }
}

export class ListarHorariosService {
  constructor(horarios) {
    this.horarios = horarios;
  }

  // El personal solo ve sus propios horarios; el administrador ve todos.
  async execute(usuario) {
    exigirRol(usuario, 'administrador', 'personal');
    return this.horarios.listar({ veterinario: usuario.rol === 'personal' ? usuario.sub : undefined });
  }
}

export class CrearHorarioService {
  constructor(horarios, verificarHorario, cola) {
    this.horarios = horarios;
    this.verificarHorario = verificarHorario;
    this.cola = cola;
  }

  async execute(usuario, datos) {
    exigirRol(usuario, 'administrador');
    return this.cola.ejecutar(async () => {
      const horario = await this.verificarHorario.execute(datos.veterinario, datos.inicio, datos.fin);
      return this.horarios.crear(horario);
    });
  }
}

export class ActualizarHorarioService {
  constructor(horarios, citas, verificarHorario, cola) {
    this.horarios = horarios;
    this.citas = citas;
    this.verificarHorario = verificarHorario;
    this.cola = cola;
  }

  async execute(usuario, datos, id) {
    exigirRol(usuario, 'administrador');
    return this.cola.ejecutar(async () => {
      const actual = existente(await this.horarios.buscarPorId(idValido(id)));
      const nuevo = await this.verificarHorario.execute(
        datos.veterinario ?? actual.veterinario,
        datos.inicio ?? actual.inicio.toISOString(),
        datos.fin ?? actual.fin.toISOString(),
        id,
      );

      // El nuevo horario no puede dejar fuera citas pendientes ya asignadas.
      const citas = await this.citas.buscarPendientesDentro(actual.veterinario, actual.inicio, actual.fin);
      exigir(
        citas.every((cita) => cita.veterinario === nuevo.veterinario && +cita.inicio >= +nuevo.inicio && +cita.fin <= +nuevo.fin),
        'Horario tiene citas asignadas',
        409,
      );

      const actualizado = await this.horarios.actualizar(id, nuevo);
      exigir(actualizado, 'Registro cambió o dejó de existir', 409);
      return actualizado;
    });
  }
}
