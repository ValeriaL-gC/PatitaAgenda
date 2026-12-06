import { Router } from 'express';
import { validarEntrada } from './validarEntrada.js';

// CU-07
export function crearGestionarMascotasRoutes(controller, autenticar) {
  const router = Router();
  router.post('/mascotas', autenticar, validarEntrada, controller.create);
  router.get('/mascotas', autenticar, validarEntrada, controller.list);
  return router;
}
