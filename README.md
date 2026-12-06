
# PatitaAgenda v2 — Backend

Sistema de reservas y gestión de turnos para una veterinaria.

Proyecto académico de Arquitectura de Software basado en un
monolito por capas, utilizando Node.js 22.13+ (recomendado Node 22),
Express, Mongoose y MongoDB 7 o superior.

El sistema no incluye frontend. Sus funcionalidades se consumen
mediante solicitudes HTTP utilizando Postman.

## 1. Tecnologías utilizadas

- Node.js
- Express
- JavaScript
- MongoDB
- Mongoose
- JWT (JSON Web Token)
- bcryptjs
- Nodemailer para la construcción de mensajes MIME
- Gmail API mediante HTTPS
- OAuth 2.0
- Postman
- Node Test Runner

## 2. Arranque en Windows (PowerShell)

1. Descomprimir el ZIP y abrir la carpeta PatitaAgenda en VS Code.

2. Verificar las versiones instaladas:

   ```powershell
   node -v
   npm -v
   ```

3. Iniciar MongoDB Server local desde los servicios de Windows
   (escuchando en 127.0.0.1:27017). MongoDB Compass es una
   herramienta de administración, no el servidor de base de datos.


4. Instalar las dependencias:

   ```powershell
   npm install
   ```

5. Crear el archivo de configuración, únicamente si no existe:

   ```powershell
   Copy-Item .env.example .env
   ```

6. Configurar JWT_SECRET con un secreto aleatorio de al menos
   32 caracteres. Se puede generar mediante:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

7. Crear los datos de demostración:

   ```powershell
   npm run seed
   ```

   Este comando crea las cuatro cuentas ficticias y una cita
   histórica pendiente. No elimina la base de datos normal.
   Repetir antes de cada ensayo si ya se atendió la cita histórica.

8. Iniciar el backend:

   ```powershell
   npm start
   ```

9. Verificar el estado de la API:

   http://localhost:3000/health

   Respuesta esperada:

   ```json
   {
     "status": "ok",
     "mongo": "conectado"
   }
   ```

   Mantener abierta la terminal del servidor.

## 3. Configuración de variables de entorno

El archivo .env.example contiene la plantilla de configuración.

```env
MONGO_URI=mongodb://127.0.0.1:27017/patitaagenda_v2
PORT=3000
JWT_SECRET=secreto_aleatorio_de_al_menos_32_caracteres

GMAIL_USER=
GMAIL_CLIENT_ID=
GMAIL_CLIENT_SECRET=
GMAIL_REFRESH_TOKEN=
```

El archivo .env contiene las credenciales privadas y no debe
compartirse ni incluirse en repositorios o archivos ZIP de entrega.

No sobrescribir un archivo .env que ya esté configurado.

## 4. Usuarios y roles del sistema

| Usuario | Rol |
|---|---|
| cliente@patita.test | Cliente |
| personal@patita.test | Personal veterinario |
| administrador@patita.test | Administrador |
| propietario@patita.test | Propietario |

Contraseña común de demostración: Patita123!

Estas cuentas son exclusivamente académicas y no deben
utilizarse en producción.

### Cliente

- Registrarse e iniciar sesión.
- Registrar y consultar sus mascotas.
- Consultar servicios y veterinarios.
- Consultar disponibilidad.
- Reservar citas.
- Reprogramar citas.
- Cancelar citas.
- Recibir notificaciones de reserva y cancelación.

### Personal veterinario

- Iniciar sesión.
- Consultar sus horarios.
- Consultar su agenda de citas.
- Registrar citas atendidas.

### Administrador

- Iniciar sesión.
- Crear y modificar servicios.
- Administrar precios.
- Crear y modificar horarios de atención.

### Propietario

- Iniciar sesión.
- Consultar reportes de citas atendidas.
- Consultar el valor total de servicios realizados.
- Consultar reportes agrupados por servicio.

### Permisos por endpoint

La autenticación se verifica en `presentation/autenticar.js` (token Bearer HS256; un token con
rol distinto de los cuatro anteriores responde 401). La autorización por rol y por propiedad del
recurso se aplica en cada servicio de la capa de aplicación (`exigirRol`, `exigirPropia`): 401 indica
token ausente o inválido; 403, rol no autorizado o recurso de otro usuario.

| Endpoint | CU | Roles permitidos |
|---|---|---|
| POST /api/auth/registro, POST /api/auth/login, GET /health | CU-06 | Público |
| GET /api/servicios, GET /api/veterinarios | CU-08 | Cualquier usuario autenticado |
| GET /api/disponibilidad | CU-08 | Cliente (con sus propias mascotas) |
| POST /api/mascotas, GET /api/mascotas | CU-07 | Cliente (solo las propias) |
| POST /api/citas | CU-01 | Cliente (mascota propia) |
| PATCH /api/citas/:id, PATCH /api/citas/:id/cancelar | CU-02 | Cliente (solo citas propias) |
| GET /api/citas | CU-03 / CU-02 | Cliente (propias), Personal (asignadas), Administrador (todas) |
| PATCH /api/citas/:id/atender | CU-03 | Personal (solo citas asignadas) |
| POST /api/servicios, PATCH /api/servicios/:id | CU-04 | Administrador |
| POST /api/horarios, PATCH /api/horarios/:id | CU-04 | Administrador |
| GET /api/horarios | CU-04 | Administrador (todos), Personal (propios) |
| GET /api/reportes | CU-05 | Propietario |

La matriz anterior se comprueba por HTTP en `tests/permisos.test.js`.

## 5. Casos de uso

| Código | Caso de uso |
|---|---|
| CU-01 | Reservar cita veterinaria |
| CU-02 | Reprogramar o cancelar cita |
| CU-03 | Gestionar agenda veterinaria |
| CU-04 | Administrar servicios y horarios |
| CU-05 | Consultar reportes del propietario |
| CU-06 | Registrar y autenticar usuarios |
| CU-07 | Registrar y consultar mascotas |
| CU-08 | Consultar servicios y disponibilidad |

Los casos de uso CU-01 a CU-04 corresponden al planteamiento
original. CU-05 a CU-08 amplían las funcionalidades del sistema.

## 6. Arquitectura monolítica por capas

El sistema se organiza en cuatro capas y, dentro de presentación y aplicación, por casos de uso.
Cada caso de uso tiene un controlador y un archivo de rutas en presentación, y un archivo de
servicios en aplicación (una clase con constructor y método execute() por operación).
Dominio y persistencia se comparten: el dominio por tipo de regla y la persistencia por entidad.

```text
PatitaAgenda/
├── src/
│   ├── server.js        conexión a MongoDB, puerto y apagado
│   ├── app.js           createApp(): crea repositorios → servicios → controladores → rutas
│   ├── presentation/    un Controller y un Routes por caso de uso (8 + 8),
│   │                    más autenticar.js y validarEntrada.js (compartidos)
│   ├── application/     un archivo de servicios por caso de uso (8),
│   │                    más ColaSerial, VerificarTurno y NotificarCitaService (compartidos)
│   ├── domain/          validaciones, cita, servicio, horario y usuario
│   └── persistence/     un repositorio por entidad, mongo.js y GmailNotificador
├── scripts/seed.js      datos de demostración
├── tests/               pruebas unitarias, HTTP y de permisos (sin MongoDB)
├── integration/         prueba contra MongoDB real
├── docs/
├── package.json
├── .env.example
└── README.md
```

### Casos de uso por capa

| CU | Presentación (`src/presentation/`) | Aplicación (`src/application/`) | Endpoints |
|---|---|---|---|
| CU-01 Reservar cita | ReservarCitaController / reservarCitaRoutes | ReservarCitaService.js: ReservarCitaService | POST /api/citas |
| CU-02 Modificar o cancelar | ModificarCancelarCitaController / modificarCancelarCitaRoutes | ModificarCancelarCitaService.js: ModificarCitaService, CancelarCitaService | PATCH /api/citas/:id, PATCH /api/citas/:id/cancelar |
| CU-03 Gestionar agenda | GestionarAgendaController / gestionarAgendaRoutes | GestionarAgendaService.js: ListarCitasService, AtenderCitaService | GET /api/citas, PATCH /api/citas/:id/atender |
| CU-04 Servicios y horarios | AdministrarServiciosHorariosController / administrarServiciosHorariosRoutes | AdministrarServiciosHorariosService.js: Crear/ActualizarServicioService, Listar/Crear/ActualizarHorarioService, VerificarHorario | POST /api/servicios, PATCH /api/servicios/:id, GET/POST /api/horarios, PATCH /api/horarios/:id |
| CU-05 Reportes (adicional) | ConsultarReportesController / consultarReportesRoutes | ConsultarReportesService.js: GenerarReporteService | GET /api/reportes |
| CU-06 Usuarios (adicional) | RegistrarAutenticarUsuariosController / registrarAutenticarUsuariosRoutes | RegistrarAutenticarUsuariosService.js: RegistrarClienteService, IniciarSesionService | POST /api/auth/registro, POST /api/auth/login |
| CU-07 Mascotas (adicional) | GestionarMascotasController / gestionarMascotasRoutes | GestionarMascotasService.js: RegistrarMascotaService, ListarMascotasService | POST/GET /api/mascotas |
| CU-08 Servicios y disponibilidad (adicional) | ConsultarServiciosDisponibilidadController / consultarServiciosDisponibilidadRoutes | ConsultarServiciosDisponibilidadService.js: ListarServiciosService, ListarVeterinariosService, ConsultarDisponibilidadService | GET /api/servicios, GET /api/veterinarios, GET /api/disponibilidad |

CU-01 a CU-04 son los casos de uso originales; CU-05 a CU-08 se incorporaron durante la
programación. NotificarCitaService (notificación por correo) no es un caso de uso: la invocan
CU-01 y CU-02 después de guardar.

### Operaciones compartidas

Se implementan una sola vez y no se duplican rutas ni lógica:

- `GET /api/citas` tiene una única ruta y un único servicio (`ListarCitasService`, CU-03). El cliente
  lo usa como "mis citas" (CU-02); el personal y el administrador, como agenda (CU-03).
- `GET /api/servicios` pertenece a CU-08 (`ListarServiciosService`); el administrador lo usa
  también en CU-04 y ve los servicios inactivos. `POST` y `PATCH /api/servicios` son de CU-04:
  misma ruta, distinto método y distinto router.
- `VerificarTurno` y `NotificarCitaService` (CU-01 y CU-02) y `ColaSerial` (CU-01 a CU-04) tienen
  archivo propio en `application/`; `app.js` crea una instancia y la entrega por constructor.
- `VerificarHorario` solo lo usan los servicios de horarios de CU-04 y está en su mismo archivo.
- `autenticar.js` y `validarEntrada.js` son middleware compartidos de la presentación.

### Presentación

Recibe las solicitudes HTTP, verifica el token (autenticar.js), valida la forma de la entrada
(validarEntrada.js), llama al servicio y responde JSON con el código HTTP correspondiente.
No contiene reglas del negocio ni accede a MongoDB.

### Aplicación

Cada clase implementa una operación de un caso de uso: verifica permisos, coordina repositorios
y aplica las reglas. Recibe sus dependencias por constructor y no conoce MongoDB.

### Dominio

Contiene las reglas del negocio independientes de Express, Mongoose y servicios externos:
validaciones, roles válidos (`ROLES`), estados de la cita, bloques de 15 minutos y
`exigirRol`/`exigirPropia`.

### Persistencia

Un repositorio por entidad con métodos con nombre (por ejemplo buscarConflictos). Los filtros y
operadores de MongoDB, los índices únicos y el esquema quedan aquí. GmailNotificador accede a
Gmail API (sistema externo).

### Flujo de una petición

```text
Postman
   |
   v
Presentación (rutas → controlador)
   |
   v
Aplicación (servicio.execute)
   |
   +------> Dominio (reglas del negocio)
   |
   v
Persistencia (repositorios) ---> MongoDB
Persistencia (GmailNotificador) ---> Gmail API
```

app.js crea las clases por caso de uso y las conecta; las dependencias siempre apuntan hacia abajo.

Decisiones: bcrypt y JWT se usan en los servicios de cuentas (regla del caso de uso); el token se
verifica en la presentación; presentación importa de dominio solo ErrorNegocio, idValido y ROLES.
Los módulos de aplicación no importan directamente los adaptadores concretos. Los filtros de
consulta se construyen internamente mediante un contrato estructural similar a MongoDB, no
mediante entradas HTTP sin validar.

El sistema constituye un único proceso desplegable. No utiliza una arquitectura de microservicios.

## 7. Decisiones y reglas del negocio

- Las duraciones de los servicios deben estar entre 15 y
  480 minutos y ser múltiplos de 15.

- Los horarios utilizan fechas explícitas y la zona horaria
  de Ecuador continental (UTC-05).

- MongoDB almacena las fechas en formato UTC.

- No se permiten horarios superpuestos del mismo veterinario.

- El cliente solamente puede operar sobre sus propias mascotas
  y citas.

- Antes de reservar se valida la mascota, el servicio activo,
  la fecha futura, el horario y los bloques ocupados.

- Los índices únicos multikey parciales protegen los bloques
  del veterinario y de la mascota frente a reservas concurrentes.

- Una cola local serializa los cambios de configuración y
  las reservas dentro de una instancia del monolito.
  No constituye un bloqueo distribuido.

- Cada veterinario puede atender una cita a la vez.

- Una cita pendiente puede reprogramarse o cancelarse antes
  de su inicio.

- Una cita solamente puede marcarse como atendida cuando
  haya iniciado y por el personal asignado.

- Las citas atendidas y canceladas tienen estados terminales.

- Cancelar una cita libera el turno para nuevas reservas.

- Reprogramar una cita libera el horario anterior.

- Los cambios de precio y duración de un servicio no alteran
  los valores pactados en citas existentes.

- Un servicio desactivado no admite nuevas reservas ni
  reprogramaciones, pero conserva las citas existentes.

- No se permite el autorregistro de roles privilegiados.

- Las contraseñas se almacenan utilizando bcrypt y la
  autenticación utiliza JWT firmado con HS256.

- El reporte del propietario contabiliza exclusivamente
  citas atendidas, agrupadas por servicio, dentro del intervalo
  inclusivo de fechas consultado.

- Los valores monetarios se expresan en USD y centavos.
  El reporte no representa pagos efectivamente cobrados.

## 8. Notificaciones mediante Gmail API

El sistema envía notificaciones reales por correo electrónico
al cliente en los siguientes eventos:

- Confirmación de reserva.
- Confirmación de cancelación.

No se envían correos por reprogramación ni por atención
de citas en la implementación actual.

### Configuración

Para habilitar el envío real se necesita:

1. Crear un proyecto en Google Cloud.
2. Habilitar Gmail API.
3. Configurar la pantalla de consentimiento OAuth.
4. Agregar la cuenta remitente como usuario de prueba.
5. Configurar el permiso:

   https://www.googleapis.com/auth/gmail.send

6. Crear las credenciales OAuth 2.0.
7. Obtener un Refresh Token con acceso sin conexión.
8. Configurar GMAIL_USER, GMAIL_CLIENT_ID,
   GMAIL_CLIENT_SECRET y GMAIL_REFRESH_TOKEN en .env.

El permiso utilizado autoriza el envío de correos sin
solicitar acceso a la lectura o eliminación de mensajes.

El modo de prueba de Google limita la vigencia del Refresh
Token a siete días para este permiso. Debe renovarse cuando
caduque.

### Cambio arquitectónico

Inicialmente se utilizaba SMTP mediante Nodemailer.

Durante las pruebas reales se identificaron problemas
de conectividad con los puertos SMTP 587 y 465.

Se sustituyó el mecanismo de envío por Gmail API mediante
HTTPS en el puerto 443 y autenticación OAuth 2.0.

Nodemailer se conserva para construir el mensaje MIME,
pero el envío se realiza mediante solicitudes HTTP.

El cambio se implementó en src/persistence/GmailNotificador.js,
sin modificar los endpoints, los casos de uso ni las reglas
principales del dominio.

### Tolerancia a fallos

La notificación se realiza de manera asíncrona después
de guardar la operación correspondiente.

Si el correo falla, la reserva o cancelación no se revierte.

El resultado se almacena en la colección notificacions
de MongoDB.

Estados posibles:

- simulada: no se configuraron credenciales de correo.
- enviada: Gmail aceptó la solicitud de envío.
- fallida: ocurrió un error durante el envío.

No existe una cola durable, reintento automático ni garantía
de entrega al apagar el proceso.

Para ensayos con usuarios ficticios se recomienda utilizar
el modo simulado, dejando vacías las cuatro variables
de Gmail.

## 9. Pruebas mediante Postman

Importar la colección:

docs/PatitaAgenda.postman_collection.json

Ejecutar las solicitudes en orden.

La colección almacena automáticamente tokens e identificadores
mediante variables.

El login del administrador calcula las fechas de demostración.

Si se reimporta la colección y ya existen horarios para
la fecha seleccionada, ajustar la variable fecha después
del login del administrador o utilizar una base independiente.

### Códigos HTTP utilizados

| Código | Significado |
|---|---|
| 200 OK | Consulta o modificación exitosa |
| 201 Created | Registro creado correctamente |
| 400 Bad Request | Datos inválidos |
| 401 Unauthorized | Token inválido o ausente |
| 403 Forbidden | Acceso denegado |
| 404 Not Found | Recurso no encontrado |
| 409 Conflict | Conflicto con las reglas del negocio |

Los códigos 401, 403 y 409 son resultados esperados
en las pruebas negativas correspondientes.

## 10. Base de datos

Conectar MongoDB Compass a:

mongodb://127.0.0.1:27017

Base de datos:

patitaagenda_v2

Colecciones:

- usuarios
- mascotas
- servicios
- horarios
- citas
- notificacions

La base de datos se encuentra separada de versiones anteriores
para evitar modificaciones en sus registros.

## 11. Pruebas automatizadas

### Pruebas de dominio, aplicación, HTTP y permisos

Ejecutar:

```powershell
npm test
```

Las pruebas usan repositorios en memoria (tests/memory.js). No requieren MongoDB ni internet.

| Archivo | Qué comprueba | Pruebas |
|---|---|---|
| tests/domain.test.js | Reglas del dominio | 6 |
| tests/application.test.js | Servicios de los casos de uso | 13 |
| tests/api.test.js | API HTTP: códigos de estado, errores y que docs/openapi.yaml coincida con las rutas registradas | 4 |
| tests/permisos.test.js | Matriz de permisos rol × endpoint, tokens inválidos (401), rol inexistente y login sin revelar si el correo existe | 4 |

Total: 27 pruebas.

### Pruebas de integración

Con MongoDB Server activo, ejecutar:

```powershell
npm run test:integracion
```

El comando carga .env mediante dotenv, pero la prueba descarta
las variables GMAIL_* para no enviar correos reales. Usa
MONGO_URI como servidor y crea una base temporal propia.

La prueba utiliza una base de datos temporal de nombre único,
que se elimina al finalizar sin afectar la base normal.

Se comprueba la integración HTTP y MongoDB, la concurrencia
de reservas, los índices únicos y los permisos por roles.

Resultado comprobado:

- Total: 1
- Superadas: 1
- Fallidas: 0

### Resultados

Los archivos docs/resultado-unitarias.txt y docs/resultado-integracion.txt corresponden a la
ejecución previa a la reorganización por casos de uso (23 pruebas unitarias y 1 de integración
superadas). Tras ejecutar `npm test` y `npm run test:integracion` conviene regenerarlos:

```powershell
npm test > docs/resultado-unitarias.txt
npm run test:integracion > docs/resultado-integracion.txt
```

## 12. Estado de verificación

Durante las pruebas locales del 4 de diciembre de 2026
se comprobó:

- Conexión real con MongoDB.
- Autenticación de los cuatro roles.
- Ejecución funcional de los ocho casos de uso en Postman.
- Rechazo de reservas duplicadas y superpuestas.
- Conservación del precio histórico de las citas.
- Liberación de turnos después de cancelar.
- Restricción de operaciones según los roles.
- Protección de citas atendidas.
- Rechazo de atención anticipada.
- Consulta de reportes del propietario.
- Recepción real del correo de reserva.
- Recepción real del correo de cancelación.
- Registro de resultados de notificaciones en MongoDB.
- Superación de las 19 pruebas de dominio y aplicación.
- Superación de la prueba de integración.

La verificación inicial realizada durante la generación
del proyecto no disponía de acceso a MongoDB ni al
registro de npm. Posteriormente se ejecutaron las pruebas
locales de integración y Postman satisfactoriamente.

Las pruebas realizadas no constituyen una certificación
de rendimiento, disponibilidad o seguridad en producción.


Pendiente tras la reorganización por casos de uso (6 de diciembre de 2026): repetir `npm test`,
`npm run test:integracion` y la colección de Postman con MongoDB activo, y actualizar la fecha y
los resultados de esta sección.

Pendiente tras la reorganización por casos de uso (6 de diciembre de 2026): repetir `npm test`,
`npm run test:integracion` y la colección de Postman con MongoDB activo, y actualizar la fecha y
los resultados de esta sección.

## 13. Limitaciones del sistema

- Proyecto académico para ejecución local.
- No incluye frontend.
- No gestiona pagos electrónicos.
- No incluye recuperación de contraseñas.
- No incluye TLS para el servidor HTTP local.
- No incluye rate limiting.
- No incluye reintentos automáticos de correo.
- No incluye administración de roles privilegiados por HTTP.
- No garantiza consistencia distribuida entre múltiples
  instancias del backend.
- Gmail API requiere conexión a internet y credenciales
  OAuth válidas.
- Los tokens JWT duran 8 horas y no se pueden revocar antes de caducar (no hay cierre de sesión
  en el servidor ni lista de tokens revocados).
- El rol viaja dentro del token y no se consulta de nuevo en la base de datos: un cambio de rol
  o la baja de un usuario no afecta a los tokens ya emitidos hasta que caduquen.
- No hay límite de intentos de inicio de sesión ni bloqueo de cuentas.

## 14. Documentación

- docs/openapi.yaml: contrato de la API REST.
- docs/bitacora.md: registro de cambios e incrementos.
- docs/trazabilidad.md: relación entre casos de uso,
  escenarios de calidad y pruebas.
- docs/PatitaAgenda.postman_collection.json:
  colección de solicitudes HTTP para demostración.

## 15. Seguridad de las credenciales

No compartir ni incluir en la entrega:

- Archivo .env.
- Secretos JWT reales.
- Client Secret de Google.
- Refresh Tokens.
- Access Tokens.
- Archivos JSON privados de credenciales OAuth.

Utilizar .env.example como plantilla pública.

Revocar y renovar las credenciales que hayan quedado
expuestas durante las pruebas.

Las cuentas que crea `npm run seed` usan una contraseña fija y pública (Patita123!), documentada en
este README. Son solo para demostración: no ejecutar el seed en una base con datos reales ni en
producción, y cambiar o eliminar esas cuentas si la base se expone.

## 16. Conclusión

PatitaAgenda implementa un sistema de gestión de turnos
veterinarios mediante un monolito por capas (presentación,
aplicación, dominio y persistencia), separando las reglas del
negocio del acceso a MongoDB y a Gmail API.

El cambio de SMTP a Gmail API se resolvió dentro de
src/persistence/GmailNotificador.js, sin modificar los casos
de uso.

El funcionamiento fue comprobado mediante solicitudes HTTP,
persistencia real en MongoDB, notificaciones por correo
electrónico y pruebas automatizadas.
