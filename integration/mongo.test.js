import 'dotenv/config';
import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { ColaSerial } from '../src/application/ColaSerial.js';
import { VerificarTurno } from '../src/application/VerificarTurno.js';
import { NotificarCitaService } from '../src/application/NotificarCitaService.js';
import { ReservarCitaService } from '../src/application/ReservarCitaService.js';
import { UsuarioRepository } from '../src/persistence/UsuarioRepository.js';
import { MascotaRepository } from '../src/persistence/MascotaRepository.js';
import { ServicioRepository } from '../src/persistence/ServicioRepository.js';
import { HorarioRepository } from '../src/persistence/HorarioRepository.js';
import { CitaRepository } from '../src/persistence/CitaRepository.js';
import { NotificacionRepository } from '../src/persistence/NotificacionRepository.js';
import { GmailNotificador } from '../src/persistence/GmailNotificador.js';

// Base temporal exclusiva. Se elimina únicamente esta BD al terminar.
test('Integración HTTP + MongoDB: dos instancias de servicios, índices únicos y roles',async()=>{
  const url=new URL(process.env.MONGO_URI||'mongodb://127.0.0.1:27017/patitaagenda_v2');
  url.pathname='/patitaagenda_test_'+process.pid+'_'+Date.now();
  const secretoJwt='secreto-exclusivo-para-pruebas-locales';
  // Las pruebas nunca envían correos reales.
  for(const v of ['GMAIL_USER','GMAIL_CLIENT_ID','GMAIL_CLIENT_SECRET','GMAIL_REFRESH_TOKEN'])delete process.env[v];
  let servidor;
  try {
    await mongoose.connect(url.toString(),{serverSelectionTimeoutMS:5000});
    const repos={usuarios:new UsuarioRepository(),mascotas:new MascotaRepository(),servicios:new ServicioRepository(),horarios:new HorarioRepository(),citas:new CitaRepository(),notificaciones:new NotificacionRepository()};
    await Promise.all(Object.values(repos).map(r=>r.crearIndices()));
    const notificador=new GmailNotificador();
    const app=createApp(repos,notificador,{secretoJwt,estadoBD:()=>mongoose.connection.readyState===1});
    servidor=app.listen(0,'127.0.0.1');await new Promise(r=>servidor.once('listening',r));
    const base=`http://127.0.0.1:${servidor.address().port}/api`;
    const llamar=async(method,path,body,token)=>{const res=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:res.status,body:await res.json()};};
    // Dos instancias del servicio de reserva, cada una con su propia cola: solo los índices de Mongo las coordinan.
    const instancia=()=>new ReservarCitaService(repos.mascotas,repos.servicios,repos.citas,new VerificarTurno(repos.horarios,repos.citas,Date.now),new ColaSerial(),new NotificarCitaService(repos.usuarios,repos.notificaciones,notificador));
    const a=instancia(), b=instancia();
    const usuarios={};
    for(const rol of ['cliente','personal','administrador','propietario']){const u=await repos.usuarios.crear({nombre:rol,email:rol+'@test.local',rol,hash:await bcrypt.hash('Patita123!',10)});usuarios[rol]={id:String(u._id),token:jwt.sign({sub:String(u._id),rol},secretoJwt,{algorithm:'HS256',expiresIn:'8h',issuer:'patitaagenda'}),actor:{sub:String(u._id),rol}};}
    const {cliente,personal,administrador}=usuarios;
    const m=await llamar('POST','/mascotas',{nombre:'Luna',especie:'perro'},cliente.token);assert.equal(m.status,201);
    const s=await llamar('POST','/servicios',{nombre:'Consulta',precio:25,duracion:30},administrador.token);assert.equal(s.status,201);
    const fecha=new Date(Date.now()+3*86400000).toISOString().slice(0,10), inicio=`${fecha}T09:00:00-05:00`;
    assert.equal((await llamar('POST','/horarios',{veterinario:personal.id,inicio,fin:`${fecha}T17:00:00-05:00`},administrador.token)).status,201);
    const d={mascota:m.body._id,servicio:s.body._id,veterinario:personal.id,inicio};
    const r=await Promise.allSettled(Array.from({length:20},(_,i)=>(i%2?a:b).execute(cliente.actor,d)));
    assert.equal(r.filter(x=>x.status==='fulfilled').length,1);assert(r.filter(x=>x.status==='rejected').every(x=>x.reason.status===409));
    const c=(await repos.citas.listar({}))[0];assert.equal((await repos.citas.listar({})).length,1);
    // Forzar una inserción directa duplicada demuestra la barrera de la BD sin la cola.
    const {_id,createdAt,updatedAt,...duplicado}=c;
    await assert.rejects(repos.citas.crear(duplicado),e=>e.status===409);
    assert.equal((await llamar('GET','/reportes',null,cliente.token)).status,403);
    assert.equal((await llamar('GET','/reportes')).status,401);
    assert.equal((await llamar('POST','/citas',d,cliente.token)).status,409);
    assert.equal((await llamar('PATCH','/citas/'+_id+'/cancelar',{},cliente.token)).status,200);
    assert.equal((await llamar('POST','/citas',d,cliente.token)).status,201);
    // Permitir finalizar notificaciones simuladas antes de limpiar.
    await new Promise(r=>setTimeout(r,150));
  } finally {
    if(servidor)await new Promise(r=>servidor.close(r));
    if(mongoose.connection.readyState===1)await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});
