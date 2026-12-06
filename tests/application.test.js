import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import {memoria} from './memory.js';
import {ColaSerial} from '../src/application/ColaSerial.js';
import {VerificarTurno} from '../src/application/VerificarTurno.js';
import {RegistrarClienteService,IniciarSesionService} from '../src/application/RegistrarAutenticarUsuariosService.js';
import {RegistrarMascotaService} from '../src/application/GestionarMascotasService.js';
import {VerificarHorario,CrearServicioService,ActualizarServicioService,CrearHorarioService,ActualizarHorarioService} from '../src/application/AdministrarServiciosHorariosService.js';
import {ConsultarDisponibilidadService} from '../src/application/ConsultarServiciosDisponibilidadService.js';
import {ModificarCitaService,CancelarCitaService} from '../src/application/ModificarCancelarCitaService.js';
import {ListarCitasService,AtenderCitaService} from '../src/application/GestionarAgendaService.js';
import {GenerarReporteService} from '../src/application/ConsultarReportesService.js';
import {NotificarCitaService} from '../src/application/NotificarCitaService.js';
import {ReservarCitaService} from '../src/application/ReservarCitaService.js';
const fecha='2030-01-02', hora=h=>`${fecha}T${h}:00-05:00`;
const error=status=>e=>e.status===status;
// Monta los servicios con repositorios en memoria; "api" conserva los nombres de operación de los escenarios.
async function setup(notificador={async enviar(){return {estado:'simulada',error:''};}}) {
  const repos=memoria();
  let ahora=Date.parse('2030-01-01T12:00:00Z');
  const reloj=()=>ahora, cola=new ColaSerial();
  const {usuarios,mascotas,servicios,horarios,citas,notificaciones}=repos;
  const verificarTurno=new VerificarTurno(horarios,citas,reloj), verificarHorario=new VerificarHorario(usuarios,horarios,reloj);
  const notificarCita=new NotificarCitaService(usuarios,notificaciones,notificador);
  const s={
    registro:new RegistrarClienteService(usuarios), login:new IniciarSesionService(usuarios,'secreto-de-pruebas-con-mas-de-32-caracteres'),
    mascota:new RegistrarMascotaService(mascotas),
    crearServicio:new CrearServicioService(servicios,cola), actualizarServicio:new ActualizarServicioService(servicios,cola),
    crearHorario:new CrearHorarioService(horarios,verificarHorario,cola), actualizarHorario:new ActualizarHorarioService(horarios,citas,verificarHorario,cola),
    disponibilidad:new ConsultarDisponibilidadService(servicios,mascotas,horarios,citas,reloj),
    reservar:new ReservarCitaService(mascotas,servicios,citas,verificarTurno,cola,notificarCita),
    citas:new ListarCitasService(citas), modificar:new ModificarCitaService(citas,servicios,verificarTurno,cola,reloj),
    cancelar:new CancelarCitaService(citas,cola,notificarCita,reloj), atender:new AtenderCitaService(citas,cola,reloj), reportes:new GenerarReporteService(citas)
  };
  const api={
    registro:(u,d)=>s.registro.execute(u,d), login:(u,d)=>s.login.execute(u,d), mascota:(u,d)=>s.mascota.execute(u,d),
    servicio:(u,d,id)=>id?s.actualizarServicio.execute(u,d,id):s.crearServicio.execute(u,d),
    horario:(u,d,id)=>id?s.actualizarHorario.execute(u,d,id):s.crearHorario.execute(u,d),
    disponibilidad:(u,d)=>s.disponibilidad.execute(u,d), reservar:(u,d)=>s.reservar.execute(u,d), citas:(u,d)=>s.citas.execute(u,d),
    modificar:(u,d,id)=>s.modificar.execute(u,d,id), cancelar:(u,d,id)=>s.cancelar.execute(u,d,id), atender:(u,d,id)=>s.atender.execute(u,d,id),
    reportes:(u,d)=>s.reportes.execute(u,d)
  };
  const hash=await bcrypt.hash('Patita123!',4);
  const actor=async(rol,n)=>{const x=await repos.usuarios.crear({nombre:n,email:n+'@test.local',rol,hash});return {sub:x._id,rol};};
  const cliente=await actor('cliente','cliente'), otro=await actor('cliente','otro'), admin=await actor('administrador','admin'), vet=await actor('personal','vet'), vet2=await actor('personal','vet2'), dueno=await actor('propietario','dueno');
  const m=await api.mascota(cliente,{nombre:'Luna',especie:'perro'}), m2=await api.mascota(otro,{nombre:'Milo',especie:'gato'});
  const sv=await api.servicio(admin,{nombre:'Consulta',precio:25,duracion:30});
  const h=await api.horario(admin,{veterinario:vet.sub,inicio:hora('09:00'),fin:hora('17:00')});
  await api.horario(admin,{veterinario:vet2.sub,inicio:hora('09:00'),fin:hora('17:00')});
  const payload={mascota:m._id,servicio:sv._id,veterinario:vet.sub,inicio:hora('09:00')};
  return {repos,api,cliente,otro,admin,vet,vet2,dueno,m,m2,s:sv,h,payload,tiempo:h=>ahora=Date.parse(h)};
}
test('registro no permite elegir rol administrador; login válido',async()=>{const f=await setup();const r=await f.api.registro(null,{nombre:'Nuevo',email:'nuevo@test.local',password:'Patita123!',rol:'administrador'});assert.equal(r.rol,'cliente');assert.equal((await f.api.login(null,{email:'nuevo@test.local',password:'Patita123!'})).rol,'cliente');});
test('reserva válida y disponibilidad actualizada por bloques',async()=>{const f=await setup();const c=await f.api.reservar(f.cliente,f.payload);assert.equal(c.estado,'pendiente');const a=await f.api.disponibilidad(f.cliente,{fecha,servicio:f.s._id,mascota:f.m._id});assert(!a.some(x=>x.inicio===new Date(hora('09:15')).toISOString()));assert(a.some(x=>x.inicio===new Date(hora('09:30')).toISOString()));});
test('20 solicitudes concurrentes: exactamente una aceptada en memoria',async()=>{const f=await setup();const r=await Promise.allSettled(Array.from({length:20},()=>f.api.reservar(f.cliente,f.payload)));assert.equal(r.filter(x=>x.status==='fulfilled').length,1);assert(r.filter(x=>x.status==='rejected').every(x=>x.reason.status===409));assert.equal((await f.repos.citas.todas()).length,1);});
test('solapamiento veterinario aunque sean diferentes mascotas',async()=>{const f=await setup();await f.api.reservar(f.cliente,f.payload);await assert.rejects(f.api.reservar(f.otro,{...f.payload,mascota:f.m2._id,inicio:hora('09:15')}),error(409));});
test('solapamiento mascota aunque sea distinto veterinario',async()=>{const f=await setup();await f.api.reservar(f.cliente,f.payload);await assert.rejects(f.api.reservar(f.cliente,{...f.payload,veterinario:f.vet2.sub,inicio:hora('09:15')}),error(409));});
test('modificar libera turno anterior y cancelar libera el nuevo',async()=>{const f=await setup();const c=await f.api.reservar(f.cliente,f.payload);const mod=await f.api.modificar(f.cliente,{inicio:hora('10:00')},c._id);assert.equal(+mod.inicio,Date.parse(hora('10:00')));await f.api.reservar(f.cliente,f.payload);await f.api.cancelar(f.cliente,{},c._id);await f.api.reservar(f.cliente,{...f.payload,inicio:hora('10:00')});await assert.rejects(f.api.cancelar(f.cliente,{},c._id),error(409));});
test('acceso horizontal: otro cliente no reserva mascota ajena, consulta disponibilidad ajena ni cambia cita',async()=>{const f=await setup();const c=await f.api.reservar(f.cliente,f.payload);for(const fn of [()=>f.api.reservar(f.otro,f.payload),()=>f.api.disponibilidad(f.otro,{fecha,servicio:f.s._id,mascota:f.m._id}),()=>f.api.modificar(f.otro,{inicio:hora('10:00')},c._id),()=>f.api.cancelar(f.otro,{},c._id)])await assert.rejects(fn(),error(403));assert.deepEqual(await f.api.citas(f.otro,{}),[]);});
test('roles: cliente/personal no configuran ni consultan reportes; propietario no atiende',async()=>{const f=await setup();for(const u of [f.cliente,f.vet]){await assert.rejects(f.api.servicio(u,{precio:1},f.s._id),error(403));await assert.rejects(f.api.horario(u,{},f.h._id),error(403));await assert.rejects(f.api.reportes(u,{}),error(403));}await assert.rejects(f.api.atender(f.dueno,{},f.s._id),error(403));});
test('agenda restringida, atención futura bloqueada, atendida inmutable, precio histórico y reporte',async()=>{const f=await setup();const c=await f.api.reservar(f.cliente,f.payload);await f.api.servicio(f.admin,{precio:90},f.s._id);assert.deepEqual(await f.api.citas(f.vet2,{}),[]);await assert.rejects(f.api.atender(f.vet2,{},c._id),error(403));await assert.rejects(f.api.atender(f.vet,{},c._id),error(409));f.tiempo(hora('10:00'));assert.equal((await f.api.atender(f.vet,{},c._id)).estado,'atendida');await assert.rejects(f.api.cancelar(f.cliente,{},c._id),error(409));await assert.rejects(f.api.modificar(f.cliente,{inicio:hora('11:00')},c._id),error(409));const r=await f.api.reportes(f.dueno,{desde:fecha,hasta:fecha});assert.equal(r.totalCostos,25);assert.equal(r.totalAtendidas,1);assert.equal(r.porServicio[0].totalCostos,25);assert(!('cliente' in r.citas[0]));});
test('horario no se solapa ni puede invalidar una reserva',async()=>{const f=await setup();await f.api.reservar(f.cliente,f.payload);await assert.rejects(f.api.horario(f.admin,{inicio:hora('10:00')},f.h._id),error(409));await assert.rejects(f.api.horario(f.admin,{veterinario:f.vet.sub,inicio:hora('10:00'),fin:hora('11:00')}),error(409));});
test('servicio inactivo y fecha fuera de horario se rechazan',async()=>{const f=await setup();await assert.rejects(f.api.reservar(f.cliente,{...f.payload,inicio:hora('18:00')}),error(409));await f.api.servicio(f.admin,{activo:false},f.s._id);await assert.rejects(f.api.reservar(f.cliente,f.payload),error(409));});
test('un fallo del correo no altera la reserva ni la cancelación',async()=>{const f=await setup({async enviar(){throw Error('SMTP simulado caído');}});const c=await f.api.reservar(f.cliente,f.payload);assert.equal((await f.repos.citas.buscarPorId(c._id)).estado,'pendiente');await f.api.cancelar(f.cliente,{},c._id);assert.equal((await f.repos.citas.buscarPorId(c._id)).estado,'cancelada');await new Promise(r=>setImmediate(r));});
test('rechaza identificador objeto, fecha inexistente y rango invertido',async()=>{const f=await setup();await assert.rejects(f.api.reservar(f.cliente,{...f.payload,veterinario:{$ne:null}}),error(400));await assert.rejects(f.api.disponibilidad(f.cliente,{fecha:'2030-02-30',servicio:f.s._id}),error(400));await assert.rejects(f.api.reportes(f.dueno,{desde:'2030-01-03',hasta:fecha}),error(400));});
