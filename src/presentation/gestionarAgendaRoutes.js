import { Router } from 'express';
import { validarEntrada } from './validarEntrada.js';

// CU-03
export function crearGestionarAgendaRoutes(controller, autenticar) {
  const router = Router();
  router.get('/citas', autenticar, validarEntrada, controller.list);
  router.patch('/citas/:id/atender', autenticar, validarEntrada, controller.atender);
  return router;
}
