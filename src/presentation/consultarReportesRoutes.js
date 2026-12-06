import { Router } from 'express';
import { validarEntrada } from './validarEntrada.js';

// CU-05
export function crearConsultarReportesRoutes(controller, autenticar) {
  const router = Router();
  router.get('/reportes', autenticar, validarEntrada, controller.generar);
  return router;
}
