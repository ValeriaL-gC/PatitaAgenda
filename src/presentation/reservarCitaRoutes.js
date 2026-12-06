import { Router } from 'express';
import { validarEntrada } from './validarEntrada.js';

// CU-01
export function crearReservarCitaRoutes(controller, autenticar) {
  const router = Router();
  router.post('/citas', autenticar, validarEntrada, controller.reservar);
  return router;
}
