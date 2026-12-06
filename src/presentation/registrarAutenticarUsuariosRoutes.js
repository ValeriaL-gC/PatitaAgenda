import { Router } from 'express';
import { validarEntrada } from './validarEntrada.js';

// CU-06
export function crearRegistrarAutenticarUsuariosRoutes(controller) {
  const router = Router();
  router.post('/auth/registro', validarEntrada, controller.registro);
  router.post('/auth/login', validarEntrada, controller.login);
  return router;
}
