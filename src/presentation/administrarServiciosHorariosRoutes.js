import { Router } from 'express';
import { validarEntrada } from './validarEntrada.js';

// CU-04
export function crearAdministrarServiciosHorariosRoutes(controller, autenticar) {
  const router = Router();
  router.get('/horarios', autenticar, validarEntrada, controller.listHorarios);
  router.post('/horarios', autenticar, validarEntrada, controller.createHorario);
  router.patch('/horarios/:id', autenticar, validarEntrada, controller.updateHorario);
  router.post('/servicios', autenticar, validarEntrada, controller.createServicio);
  router.patch('/servicios/:id', autenticar, validarEntrada, controller.updateServicio);
  return router;
}
