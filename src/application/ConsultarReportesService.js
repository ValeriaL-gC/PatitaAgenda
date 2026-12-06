import { exigir, diaLocal, DIA } from '../domain/validaciones.js';
import { exigirRol } from '../domain/usuario.js';

// CU-05 Consultar reportes del propietario.

export class GenerarReporteService {
  constructor(citas) {
    this.citas = citas;
  }

  async execute(usuario, datos) {
    exigirRol(usuario, 'propietario');
    const desde = datos.desde === undefined ? null : diaLocal(datos.desde);
    const hasta = datos.hasta === undefined ? null : diaLocal(datos.hasta);
    exigir(!desde || !hasta || +desde <= +hasta, 'Rango de fechas inválido');

    const atendidas = await this.citas.listarAtendidas({
      desde: desde ?? undefined,
      hasta: hasta ? new Date(+hasta + DIA) : undefined,
    });

    // Los costos se suman en centavos para evitar errores de redondeo.
    const grupos = new Map();
    let totalCentavos = 0;
    for (const cita of atendidas) {
      const centavos = Math.round(cita.precio * 100);
      totalCentavos += centavos;
      const grupo = grupos.get(cita.servicio) || {
        servicio: cita.servicio,
        nombre: cita.nombreServicio || 'Servicio',
        cantidad: 0,
        centavos: 0,
      };
      grupo.cantidad++;
      grupo.centavos += centavos;
      grupos.set(cita.servicio, grupo);
    }

    return {
      totalAtendidas: atendidas.length,
      totalCostos: totalCentavos / 100,
      moneda: 'USD',
      porServicio: [...grupos.values()].map(({ centavos, ...grupo }) => ({ ...grupo, totalCostos: centavos / 100 })),
      citas: atendidas.map((cita) => ({
        id: String(cita._id),
        servicio: cita.servicio,
        nombreServicio: cita.nombreServicio,
        inicio: cita.inicio,
        precio: cita.precio,
        estado: cita.estado,
      })),
    };
  }
}
