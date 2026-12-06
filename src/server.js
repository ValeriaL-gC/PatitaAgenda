import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { UsuarioRepository } from './persistence/UsuarioRepository.js';
import { MascotaRepository } from './persistence/MascotaRepository.js';
import { ServicioRepository } from './persistence/ServicioRepository.js';
import { HorarioRepository } from './persistence/HorarioRepository.js';
import { CitaRepository } from './persistence/CitaRepository.js';
import { NotificacionRepository } from './persistence/NotificacionRepository.js';
import { GmailNotificador } from './persistence/GmailNotificador.js';

try {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('Configura JWT_SECRET de al menos 32 caracteres en .env');
  }
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/patitaagenda_v2', {
    serverSelectionTimeoutMS: 5000,
  });

  const repositorios = {
    usuarios: new UsuarioRepository(),
    mascotas: new MascotaRepository(),
    servicios: new ServicioRepository(),
    horarios: new HorarioRepository(),
    citas: new CitaRepository(),
    notificaciones: new NotificacionRepository(),
  };
  await Promise.all(Object.values(repositorios).map((repositorio) => repositorio.crearIndices()));

  const app = createApp(repositorios, new GmailNotificador(), {
    secretoJwt: process.env.JWT_SECRET,
    estadoBD: () => mongoose.connection.readyState === 1,
  });
  const puerto = Number(process.env.PORT || 3000);
  const server = app.listen(puerto, '127.0.0.1', () => {
    console.log(`PatitaAgenda API: http://localhost:${puerto}/health`);
  });

  for (const senal of ['SIGINT', 'SIGTERM']) {
    process.once(senal, () => server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    }));
  }
} catch (error) {
  console.error('No se pudo iniciar:', error.message);
  await mongoose.disconnect();
  process.exitCode = 1;
}
