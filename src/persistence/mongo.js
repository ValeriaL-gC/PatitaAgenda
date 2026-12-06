import mongoose from 'mongoose';
import { ErrorNegocio } from '../domain/validaciones.js';

// Utilidades compartidas por los repositorios de MongoDB.
export const str = { type: String, required: true };
export const fecha = { type: Date, required: true };
export const crearEsquema = (campos) => new mongoose.Schema(campos, { timestamps: true, versionKey: false });

// Traduce errores de MongoDB a errores de negocio.
export async function traducir(operacion) {
  try {
    return await operacion();
  } catch (error) {
    if (error.code === 11000) throw new ErrorNegocio(409, 'Registro duplicado o turno ocupado');
    if (error.name === 'ValidationError' || error.name === 'CastError') throw new ErrorNegocio(400, 'Datos inválidos');
    throw error;
  }
}
