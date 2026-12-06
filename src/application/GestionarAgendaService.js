import { idValido, diaLocal, DIA, exigir, existente } from '../domain/validaciones.js';
import { exigirRol } from '../domain/usuario.js';
import { pendiente } from '../domain/cita.js';

// CU-03 Gestionar la agenda veterinaria.

// Sirve a CU-02 (el cliente consulta sus citas) y a CU-03 (agenda del personal y del administrador).
export class ListarCitasService {
  constructor(citas) {
    this.citas = citas;
  }

  async execute(usuario, datos) {
    exigirRol(usuario, 'cliente', 'personal', 'administrador');
    const filtro = {};
    if (usuario.rol === 'cliente') filtro.cliente = usuario.sub;
    if (usuario.rol === 'personal') filtro.veterinario = usuario.sub;

    if (datos.fecha !== undefined) {
      const dia = diaLocal(datos.fecha);
      filtro.desde = dia;
      filtro.hasta = new Date(+dia + DIA);
    }
    if (datos.veterinario !== undefined) {
      exigirRol(usuario, 'administrador');
      filtro.veterinario = idValido(datos.veterinario);
    }
    return this.citas.listar(filtro);
  }
}

export class AtenderCitaService {
  constructor(citas, cola, reloj) {
    this.citas = citas;
    this.cola = cola;
    this.reloj = reloj;
  }

  async execute(usuario, _datos, id) {
    exigirRol(usuario, 'personal');
    return this.cola.ejecutar(async () => {
      const cita = existente(await this.citas.buscarPorId(idValido(id)));
      exigir(cita.veterinario === usuario.sub, 'Acceso denegado', 403);
      pendiente(cita);
      exigir(+cita.inicio <= this.reloj(), 'La cita todavía no ha iniciado', 409);

      const atendida = await this.citas.actualizar(id, { estado: 'atendida', atendidaEn: new Date(this.reloj()) }, 'pendiente');
      exigir(atendida, 'Registro cambió o dejó de existir', 409);
      return atendida;
    });
  }
}
