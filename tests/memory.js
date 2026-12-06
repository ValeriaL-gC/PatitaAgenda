// Repositorios en memoria para pruebas unitarias de los servicios, no para producción.
// Implementan los mismos métodos con nombre que los repositorios de MongoDB.
const OCUPADAS = ['pendiente', 'atendida'];

export function memoria() {
  let secuencia = 0;
  const copia = (x) => structuredClone(x);
  const nuevoId = () => (++secuencia).toString(16).padStart(24, '0');

  class Tabla {
    filas = [];
    async crear(datos) {
      const fila = { ...copia(datos), _id: nuevoId() };
      this.filas.push(fila);
      return copia(fila);
    }
    async buscarPorId(id) {
      return copia(this.filas.find((x) => x._id === id) || null);
    }
    async todas() {
      return copia(this.filas);
    }
    async actualizar(id, datos, estadoActual) {
      const fila = this.filas.find((x) => x._id === id && (!estadoActual || x.estado === estadoActual));
      if (!fila) return null;
      Object.assign(fila, copia(datos));
      return copia(fila);
    }
  }

  const solapa = (x, inicio, fin) => +x.inicio < +fin && +x.fin > +inicio;
  const dentroDe = (x, desde, hasta) => (!desde || +x.inicio >= +desde) && (!hasta || +x.inicio < +hasta);

  class Usuarios extends Tabla {
    async buscarPorEmail(email) { return copia(this.filas.find((x) => x.email === email) || null); }
    async listarPersonal() { return copia(this.filas.filter((x) => x.rol === 'personal')); }
  }
  class Mascotas extends Tabla {
    async listarPorCliente(cliente) { return copia(this.filas.filter((x) => x.cliente === cliente)); }
  }
  class Servicios extends Tabla {
    async listar({ soloActivos }) { return copia(this.filas.filter((x) => !soloActivos || x.activo)); }
  }
  class Horarios extends Tabla {
    async listar({ veterinario } = {}) { return copia(this.filas.filter((x) => !veterinario || x.veterinario === veterinario)); }
    async buscarQueCubren(veterinario, inicio, fin) {
      return copia(this.filas.filter((x) => x.veterinario === veterinario && +x.inicio <= +inicio && +x.fin >= +fin));
    }
    async buscarSolapados(inicio, fin, veterinario) {
      return copia(this.filas.filter((x) => (!veterinario || x.veterinario === veterinario) && solapa(x, inicio, fin)));
    }
  }
  class Citas extends Tabla {
    async buscarConflictos(bloquesVet, bloquesMascota) {
      return copia(this.filas.filter((x) => OCUPADAS.includes(x.estado)
        && (x.bloquesVet.some((b) => bloquesVet.includes(b)) || x.bloquesMascota.some((b) => bloquesMascota.includes(b)))));
    }
    async buscarOcupadasEntre(inicio, fin) {
      return copia(this.filas.filter((x) => OCUPADAS.includes(x.estado) && solapa(x, inicio, fin)));
    }
    async buscarPendientesDentro(veterinario, inicio, fin) {
      return copia(this.filas.filter((x) => x.veterinario === veterinario && x.estado === 'pendiente'
        && +x.inicio >= +inicio && +x.fin <= +fin));
    }
    async listar({ cliente, veterinario, desde, hasta } = {}) {
      return copia(this.filas
        .filter((x) => (!cliente || x.cliente === cliente) && (!veterinario || x.veterinario === veterinario) && dentroDe(x, desde, hasta))
        .sort((a, b) => +a.inicio - +b.inicio));
    }
    async listarAtendidas({ desde, hasta } = {}) {
      return copia(this.filas.filter((x) => x.estado === 'atendida' && dentroDe(x, desde, hasta)));
    }
  }

  return {
    usuarios: new Usuarios(),
    mascotas: new Mascotas(),
    servicios: new Servicios(),
    horarios: new Horarios(),
    citas: new Citas(),
    notificaciones: new Tabla(),
  };
}
