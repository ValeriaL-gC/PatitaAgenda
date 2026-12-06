const ASUNTOS = {
  reserva: 'PatitaAgenda - Reserva confirmada',
  cancelación: 'PatitaAgenda - Cita cancelada',
};

// Notifica al cliente (alcance: solo reservas y cancelaciones).
// Se ejecuta después de persistir y nunca lanza: un fallo de correo no cambia el resultado de la cita.
export class NotificarCitaService {
  constructor(usuarios, notificaciones, notificador) {
    this.usuarios = usuarios;
    this.notificaciones = notificaciones;
    this.notificador = notificador;
  }

  async execute(cita, clienteId, evento) {
    if (!(evento in ASUNTOS)) return;
    try {
      const cliente = await this.usuarios.buscarPorId(clienteId);
      const resultado = await this.notificador.enviar({
        para: cliente.email,
        asunto: ASUNTOS[evento],
        texto: this.armarTexto(cita, cliente, evento),
      });
      await this.notificaciones.crear({
        cita: String(cita._id),
        email: cliente.email,
        evento,
        estado: resultado.estado,
        error: resultado.error,
      });
    } catch (error) {
      console.error('Notificación fallida:', error.message);
    }
  }

  armarTexto(cita, cliente, evento) {
    const reserva = evento === 'reserva';
    const fecha = new Date(cita.inicio).toLocaleString('es-EC', { timeZone: 'America/Guayaquil' });
    return [
      `Hola ${cliente.nombre},`,
      '',
      reserva
        ? 'Tu cita veterinaria ha sido reservada correctamente.'
        : 'Tu cita veterinaria ha sido cancelada correctamente.',
      '',
      `Servicio: ${cita.nombreServicio}`,
      `Fecha y hora: ${fecha}`,
      ...(reserva
        ? [`Costo: $${Number(cita.precio).toFixed(2)}`]
        : ['Puedes realizar una nueva reserva cuando lo necesites.']),
      '',
      'Atentamente,',
      'PatitaAgenda.',
    ].join('\n');
  }
}
