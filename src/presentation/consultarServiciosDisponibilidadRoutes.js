import { Router } from 'express';
import { validarEntrada } from './validarEntrada.js';

// CU-08
export function crearConsultarServiciosDisponibilidadRoutes(controller, autenticar) {
  const router = Router();
  router.get('/servicios', autenticar, validarEntrada, controller.listServicios);
  router.get('/veterinarios', autenticar, validarEntrada, controller.veterinarios);
  router.get('/disponibilidad', autenticar, validarEntrada, controller.disponibilidad);
  return router;
}
