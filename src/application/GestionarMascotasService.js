import { texto } from '../domain/validaciones.js';
import { exigirRol } from '../domain/usuario.js';

// CU-07 Registrar y consultar mascotas (cliente).

export class RegistrarMascotaService {
  constructor(mascotas) {
    this.mascotas = mascotas;
  }

  async execute(usuario, datos) {
    exigirRol(usuario, 'cliente');
    return this.mascotas.crear({ cliente: usuario.sub, nombre: texto(datos.nombre), especie: texto(datos.especie) });
  }
}

export class ListarMascotasService {
  constructor(mascotas) {
    this.mascotas = mascotas;
  }

  async execute(usuario) {
    exigirRol(usuario, 'cliente');
    return this.mascotas.listarPorCliente(usuario.sub);
  }
}
