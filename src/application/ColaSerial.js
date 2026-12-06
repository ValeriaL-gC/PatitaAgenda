// Ejecuta las operaciones críticas una tras otra dentro de la única instancia del monolito.
// Los índices únicos de MongoDB protegen además los bloques; la cola NO es un bloqueo distribuido.
export class ColaSerial {
  constructor() {
    this.cola = Promise.resolve();
  }

  ejecutar(operacion) {
    const resultado = this.cola.then(operacion);
    this.cola = resultado.catch(() => {});
    return resultado;
  }
}
