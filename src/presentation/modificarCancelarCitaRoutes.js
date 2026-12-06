import { Router } from 'express';
import { validarEntrada } from './validarEntrada.js';

// CU-02
export function crearModificarCancelarCitaRoutes(controller, autenticar) {
  const router = Router();
  router.patch('/citas/:id', autenticar, validarEntrada, controller.modificar);
  router.patch('/citas/:id/cancelar', autenticar, validarEntrada, controller.cancelar);
  return router;
}
