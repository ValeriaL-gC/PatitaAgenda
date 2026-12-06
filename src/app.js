import express from 'express';
import { ColaSerial } from './application/ColaSerial.js';
import { VerificarTurno } from './application/VerificarTurno.js';
import { NotificarCitaService } from './application/NotificarCitaService.js';
import { ReservarCitaService } from './application/ReservarCitaService.js';
import { ModificarCitaService, CancelarCitaService } from './application/ModificarCancelarCitaService.js';
import { ListarCitasService, AtenderCitaService } from './application/GestionarAgendaService.js';
import {
  VerificarHorario,
  CrearServicioService,
  ActualizarServicioService,
  ListarHorariosService,
  CrearHorarioService,
  ActualizarHorarioService,
} from './application/AdministrarServiciosHorariosService.js';
import { GenerarReporteService } from './application/ConsultarReportesService.js';
import { RegistrarClienteService, IniciarSesionService } from './application/RegistrarAutenticarUsuariosService.js';
import { RegistrarMascotaService, ListarMascotasService } from './application/GestionarMascotasService.js';
import {
  ListarServiciosService,
  ListarVeterinariosService,
  ConsultarDisponibilidadService,
} from './application/ConsultarServiciosDisponibilidadService.js';
import { crearAutenticar } from './presentation/autenticar.js';
import { ReservarCitaController } from './presentation/ReservarCitaController.js';
import { crearReservarCitaRoutes } from './presentation/reservarCitaRoutes.js';
import { ModificarCancelarCitaController } from './presentation/ModificarCancelarCitaController.js';
import { crearModificarCancelarCitaRoutes } from './presentation/modificarCancelarCitaRoutes.js';
import { GestionarAgendaController } from './presentation/GestionarAgendaController.js';
import { crearGestionarAgendaRoutes } from './presentation/gestionarAgendaRoutes.js';
import { AdministrarServiciosHorariosController } from './presentation/AdministrarServiciosHorariosController.js';
import { crearAdministrarServiciosHorariosRoutes } from './presentation/administrarServiciosHorariosRoutes.js';
import { ConsultarReportesController } from './presentation/ConsultarReportesController.js';
import { crearConsultarReportesRoutes } from './presentation/consultarReportesRoutes.js';
import { RegistrarAutenticarUsuariosController } from './presentation/RegistrarAutenticarUsuariosController.js';
import { crearRegistrarAutenticarUsuariosRoutes } from './presentation/registrarAutenticarUsuariosRoutes.js';
import { GestionarMascotasController } from './presentation/GestionarMascotasController.js';
import { crearGestionarMascotasRoutes } from './presentation/gestionarMascotasRoutes.js';
import { ConsultarServiciosDisponibilidadController } from './presentation/ConsultarServiciosDisponibilidadController.js';
import { crearConsultarServiciosDisponibilidadRoutes } from './presentation/consultarServiciosDisponibilidadRoutes.js';

// Compone las capas por caso de uso: repositorios → servicios → controladores → rutas.
// repositorios: { usuarios, mascotas, servicios, horarios, citas, notificaciones }
export function createApp(repositorios, notificador, { secretoJwt, estadoBD = () => true, reloj = Date.now }) {
  const { usuarios, mascotas, servicios, horarios, citas, notificaciones } = repositorios;

  const cola = new ColaSerial();
  const verificarTurno = new VerificarTurno(horarios, citas, reloj);
  const verificarHorario = new VerificarHorario(usuarios, horarios, reloj);
  const notificarCita = new NotificarCitaService(usuarios, notificaciones, notificador);

  // CU-01 Reservar cita
  const reservarCitaController = new ReservarCitaController(
    new ReservarCitaService(mascotas, servicios, citas, verificarTurno, cola, notificarCita),
  );
  // CU-02 Modificar o cancelar cita
  const modificarCancelarCitaController = new ModificarCancelarCitaController(
    new ModificarCitaService(citas, servicios, verificarTurno, cola, reloj),
    new CancelarCitaService(citas, cola, notificarCita, reloj),
  );
  // CU-03 Gestionar agenda (también atiende GET /api/citas del cliente)
  const gestionarAgendaController = new GestionarAgendaController(
    new ListarCitasService(citas),
    new AtenderCitaService(citas, cola, reloj),
  );
  // CU-04 Administrar servicios y horarios
  const administrarServiciosHorariosController = new AdministrarServiciosHorariosController(
    new ListarHorariosService(horarios),
    new CrearHorarioService(horarios, verificarHorario, cola),
    new ActualizarHorarioService(horarios, citas, verificarHorario, cola),
    new CrearServicioService(servicios, cola),
    new ActualizarServicioService(servicios, cola),
  );
  // CU-05 Consultar reportes
  const consultarReportesController = new ConsultarReportesController(new GenerarReporteService(citas));
  // CU-06 Registrar y autenticar usuarios
  const registrarAutenticarUsuariosController = new RegistrarAutenticarUsuariosController(
    new RegistrarClienteService(usuarios),
    new IniciarSesionService(usuarios, secretoJwt),
  );
  // CU-07 Registrar y consultar mascotas
  const gestionarMascotasController = new GestionarMascotasController(
    new RegistrarMascotaService(mascotas),
    new ListarMascotasService(mascotas),
  );
  // CU-08 Consultar servicios, veterinarios y disponibilidad
  const consultarServiciosDisponibilidadController = new ConsultarServiciosDisponibilidadController(
    new ListarServiciosService(servicios),
    new ListarVeterinariosService(usuarios),
    new ConsultarDisponibilidadService(servicios, mascotas, horarios, citas, reloj),
  );

  const autenticar = crearAutenticar(secretoJwt);
  const app = express();
  app.disable('x-powered-by');
  app.set('query parser', 'simple');
  app.use(express.json({ limit: '32kb' }));

  app.get('/health', (_request, response) => {
    const ok = estadoBD();
    response.status(ok ? 200 : 503).json({ status: ok ? 'ok' : 'no disponible', mongo: ok ? 'conectado' : 'desconectado' });
  });
  app.use('/api', crearRegistrarAutenticarUsuariosRoutes(registrarAutenticarUsuariosController));
  app.use('/api', crearGestionarMascotasRoutes(gestionarMascotasController, autenticar));
  app.use('/api', crearConsultarServiciosDisponibilidadRoutes(consultarServiciosDisponibilidadController, autenticar));
  app.use('/api', crearAdministrarServiciosHorariosRoutes(administrarServiciosHorariosController, autenticar));
  app.use('/api', crearReservarCitaRoutes(reservarCitaController, autenticar));
  app.use('/api', crearModificarCancelarCitaRoutes(modificarCancelarCitaController, autenticar));
  app.use('/api', crearGestionarAgendaRoutes(gestionarAgendaController, autenticar));
  app.use('/api', crearConsultarReportesRoutes(consultarReportesController, autenticar));

  app.use((_request, response) => response.status(404).json({ error: 'Ruta no encontrada' }));
  app.use((error, request, response, _next) => {
    const status = error.status >= 400 && error.status < 600 ? error.status : 500;
    if ([401, 403, 500].includes(status)) console.error(status, request.path, error.message);
    const mensaje = status === 500
      ? 'Error interno'
      : status === 400 && error.type === 'entity.parse.failed' ? 'JSON inválido' : error.message;
    response.status(status).json({ error: mensaje });
  });

  return app;
}
