import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { diaLocal, DIA, BLOQUE } from '../src/domain/validaciones.js';
import { clavesTurno } from '../src/domain/cita.js';
import { UsuarioRepository } from '../src/persistence/UsuarioRepository.js';
import { MascotaRepository } from '../src/persistence/MascotaRepository.js';
import { ServicioRepository } from '../src/persistence/ServicioRepository.js';
import { HorarioRepository } from '../src/persistence/HorarioRepository.js';
import { CitaRepository } from '../src/persistence/CitaRepository.js';

// Datos ficticios para la exposición. No borra citas ni usuarios existentes.
const usuariosRepo = new UsuarioRepository();
const mascotasRepo = new MascotaRepository();
const serviciosRepo = new ServicioRepository();
const horariosRepo = new HorarioRepository();
const citasRepo = new CitaRepository();

console.warn('ADVERTENCIA: el seed crea cuentas con contraseña fija y pública (Patita123!). Úselo solo en bases de demostración, nunca en producción.');

try {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/patitaagenda_v2', {
    serverSelectionTimeoutMS: 5000,
  });
  await Promise.all([usuariosRepo, mascotasRepo, serviciosRepo, horariosRepo, citasRepo].map((r) => r.crearIndices()));

  const usuarios = {};
  for (const rol of ['cliente', 'personal', 'administrador', 'propietario']) {
    const email = `${rol}@patita.test`;
    usuarios[rol] = await usuariosRepo.buscarPorEmail(email)
      || await usuariosRepo.crear({ nombre: rol, email, rol, hash: await bcrypt.hash('Patita123!', 10) });
  }
  const cliente = String(usuarios.cliente._id);
  const veterinario = String(usuarios.personal._id);

  const nombreMascota = 'Milo (demo histórico)';
  const mascota = (await mascotasRepo.listarPorCliente(cliente)).find((m) => m.nombre === nombreMascota)
    || await mascotasRepo.crear({ cliente, nombre: nombreMascota, especie: 'gato' });

  const nombreServicio = 'Consulta histórica (demo)';
  const servicio = (await serviciosRepo.listar({ soloActivos: false })).find((s) => s.nombre === nombreServicio)
    || await serviciosRepo.crear({ nombre: nombreServicio, precio: 20, duracion: 30, activo: true });

  const hoy = diaLocal(new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10));
  const ayer = new Date(+hoy - DIA);
  const inicioDia = new Date(+ayer + 9 * 3600000);
  const finDia = new Date(+ayer + 17 * 3600000);

  const horarios = await horariosRepo.listar({ veterinario });
  if (!horarios.some((h) => +h.inicio === +inicioDia && +h.fin === +finDia)) {
    await horariosRepo.crear({ veterinario, inicio: inicioDia, fin: finDia });
  }

  const delDia = await citasRepo.listar({ veterinario, desde: ayer, hasta: hoy });
  if (!delDia.some((c) => c.demo && c.estado === 'pendiente')) {
    const ocupadas = await citasRepo.buscarOcupadasEntre(inicioDia, finDia);
    const bloquesVet = new Set(ocupadas.flatMap((c) => c.bloquesVet));
    const bloquesMascota = new Set(ocupadas.flatMap((c) => c.bloquesMascota));
    let creada = false;
    for (let t = +inicioDia; t + 30 * 60000 <= +finDia; t += BLOQUE) {
      const inicio = new Date(t);
      const claves = clavesTurno(String(mascota._id), veterinario, inicio.toISOString(), 30);
      if (claves.bloquesVet.some((b) => bloquesVet.has(b)) || claves.bloquesMascota.some((b) => bloquesMascota.has(b))) continue;
      await citasRepo.crear({
        ...claves,
        cliente,
        veterinario,
        mascota: String(mascota._id),
        servicio: String(servicio._id),
        nombreServicio: servicio.nombre,
        precio: servicio.precio,
        inicio,
        fin: new Date(t + 30 * 60000),
        estado: 'pendiente',
        demo: true,
      });
      creada = true;
      break;
    }
    if (!creada) throw new Error('No quedan turnos históricos demo libres. Utiliza otra base de pruebas.');
  }
  console.log('Cuentas y cita histórica demo listas. Fecha:', new Date(+ayer - 5 * 3600000).toISOString().slice(0, 10));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
