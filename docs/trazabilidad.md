
# Matriz de trazabilidad - PatitaAgenda

## Información general

- Sistema: PatitaAgenda.
- Asignatura: Arquitectura de Software.
- Integrantes:
  - Valeria García Cajas.
  - Shamir Delgado García.
  - Abigail Bailón García.

## Objetivo

Relacionar los casos de uso, las reglas del negocio y los escenarios
de calidad definidos anteriormente con las funcionalidades
desarrolladas en el sistema PatitaAgenda.

## 1. Trazabilidad de los casos de uso

Los casos de uso CU-01 a CU-04 corresponden al planteamiento
original del proyecto. Los casos de uso CU-05 a CU-08 complementan
las funcionalidades consideradas dentro del alcance inicial.

| Código | Caso de uso | Actor | Funcionalidad implementada |
|---|---|---|---|
| CU-01 | Reservar cita | Cliente | Registro de citas según la disponibilidad. |
| CU-02 | Modificar o cancelar cita | Cliente | Gestión de las citas registradas. |
| CU-03 | Gestionar agenda | Personal veterinario | Consulta de citas y registro de atenciones. |
| CU-04 | Administrar servicios y horarios | Administrador | Gestión de servicios, precios y horarios. |
| CU-05 | Consultar reportes | Propietario | Consulta de atenciones y costos. |
| CU-06 | Registrar y autenticar usuarios | Usuarios del sistema | Registro de clientes e inicio de sesión. |
| CU-07 | Gestionar mascotas | Cliente | Registro y consulta de mascotas. |
| CU-08 | Consultar servicios y disponibilidad | Cliente | Visualización de servicios y turnos disponibles. |

Las funcionalidades fueron comprobadas mediante pruebas
realizadas durante el desarrollo del backend.

### 1.1 Casos de uso, endpoints, archivos y pruebas

Presentación: `src/presentation/<CU>Controller.js` y `<cu>Routes.js`. Aplicación: `src/application/<CU>Service.js`.
Dominio y persistencia son compartidos (`src/domain/`, `src/persistence/`).

| CU | Endpoints | Presentación | Aplicación | Pruebas |
|---|---|---|---|---|
| CU-01 | POST /api/citas | ReservarCitaController, reservarCitaRoutes | ReservarCitaService.js (+ VerificarTurno, ColaSerial, NotificarCitaService) | application.test.js (reserva, concurrencia, solapamientos, servicio inactivo); api.test.js (flujo); integration/mongo.test.js |
| CU-02 | PATCH /api/citas/:id, PATCH /api/citas/:id/cancelar (y GET /api/citas como "mis citas") | ModificarCancelarCitaController, modificarCancelarCitaRoutes | ModificarCancelarCitaService.js | application.test.js (modificar/cancelar libera turno, acceso horizontal); api.test.js (flujo) |
| CU-03 | GET /api/citas, PATCH /api/citas/:id/atender | GestionarAgendaController, gestionarAgendaRoutes | GestionarAgendaService.js | application.test.js (agenda restringida, atención futura, atendida inmutable); api.test.js (flujo) |
| CU-04 | POST/PATCH /api/servicios, GET/POST /api/horarios, PATCH /api/horarios/:id | AdministrarServiciosHorariosController, administrarServiciosHorariosRoutes | AdministrarServiciosHorariosService.js (+ ColaSerial) | application.test.js (roles, horario sin solapes, servicio inactivo); api.test.js (flujo) |
| CU-05 | GET /api/reportes | ConsultarReportesController, consultarReportesRoutes | ConsultarReportesService.js | application.test.js (reporte, roles); api.test.js (403) |
| CU-06 | POST /api/auth/registro, POST /api/auth/login | RegistrarAutenticarUsuariosController, registrarAutenticarUsuariosRoutes | RegistrarAutenticarUsuariosService.js | application.test.js (registro sin rol privilegiado, login); permisos.test.js (login sin revelar correos) |
| CU-07 | POST/GET /api/mascotas | GestionarMascotasController, gestionarMascotasRoutes | GestionarMascotasService.js | api.test.js (flujo, 400); permisos.test.js |
| CU-08 | GET /api/servicios, GET /api/veterinarios, GET /api/disponibilidad | ConsultarServiciosDisponibilidadController, consultarServiciosDisponibilidadRoutes | ConsultarServiciosDisponibilidadService.js | application.test.js (disponibilidad por bloques, acceso ajeno); api.test.js (flujo); permisos.test.js |

Operaciones compartidas: `GET /api/citas` (CU-02 y CU-03) y `GET /api/servicios` (CU-04 y CU-08) tienen
una sola ruta y un solo servicio, ubicados en CU-03 y CU-08 respectivamente.

Permisos y errores 401/403 de todos los endpoints: `tests/permisos.test.js` (matriz rol × endpoint)
y la tabla "Permisos por endpoint" del README. El contrato de cada operación está en `docs/openapi.yaml`.

## 2. Trazabilidad de los escenarios de calidad

| Código | Escenario de calidad | Implementación | Estado |
|---|---|---|---|
| QA-01 | Concurrencia | Validaciones para evitar reservas duplicadas y superpuestas. | Validación parcial. |
| QA-02 | Rendimiento | Organización y optimización de las consultas a la base de datos. | Pendiente de evaluación formal. |
| QA-03 | Seguridad | Autenticación y control de acceso según los roles de los usuarios; rechazo de tokens con rol inválido; login sin revelar si el correo existe. Limitaciones: tokens de 8 horas sin revocación y sin límite de intentos de login. | Validación parcial (matriz de permisos automatizada en tests/permisos.test.js). |
| QA-04 | Usabilidad | Organización de las funcionalidades y mensajes de respuesta. | Pendiente de evaluación formal. |
| QA-05 | Tolerancia a fallos | Manejo de errores relacionados con el servicio de notificaciones. | Validación parcial. |
| QA-06 | Integridad de estados | Control de los estados y modificaciones de las citas. | Validación parcial. |

Los escenarios de calidad fueron considerados durante el
desarrollo del sistema.

Se realizaron pruebas para comprobar su funcionamiento,
aunque todavía quedan pendientes algunas evaluaciones
establecidas en los documentos del criterio 1.

## 3. Trazabilidad de las reglas del negocio

| Código | Regla del negocio | Aplicación en el sistema |
|---|---|---|
| R-01 | Evitar reservas duplicadas y superpuestas. | Validación de la disponibilidad de las citas. |
| R-02 | El sistema está destinado inicialmente a una veterinaria. | Desarrollo de un sistema centralizado. |
| R-03 | Respetar los horarios y la capacidad de atención. | Control de horarios y turnos disponibles. |
| R-04 | Restringir las operaciones administrativas. | Control de permisos según el rol del usuario. |
| R-05 | Notificar al cliente sobre las reservas y cancelaciones. | Envío de correos electrónicos sin afectar la operación principal en caso de fallo. |

## 4. Relación con la arquitectura

El sistema se desarrolló mediante una arquitectura monolítica
por capas, considerando cuatro capas principales.

| Capa | Responsabilidad |
|---|---|
| Presentación | Gestionar las solicitudes y respuestas del sistema. |
| Aplicación | Coordinar los casos de uso. |
| Dominio | Contener las reglas del negocio. |
| Persistencia | Gestionar el almacenamiento de información y la comunicación con servicios externos. |

Esta organización permite mantener una separación de
responsabilidades entre los componentes del sistema,
facilitando su mantenimiento y futuras modificaciones.

## 5. Verificación del sistema

Durante el desarrollo se realizaron diferentes pruebas
para comprobar las funcionalidades implementadas.

Entre las principales actividades de verificación se incluyen:

- Comprobación de la conexión con la base de datos.
- Pruebas de registro y autenticación de usuarios.
- Pruebas de gestión de citas veterinarias.
- Comprobación de las restricciones y permisos.
- Pruebas de administración de servicios y horarios.
- Comprobación de los reportes del propietario.
- Pruebas de notificaciones por correo electrónico.
- Ejecución de pruebas automatizadas y de integración.

Las pruebas realizadas permitieron identificar dificultades,
realizar ajustes y comprobar el funcionamiento de las
principales funcionalidades del sistema.

## 6. Herramientas de verificación

| Herramienta | Propósito |
|---|---|
| Postman | Comprobar las funcionalidades del backend. |
| MongoDB Compass | Consultar y verificar la información almacenada. |
| Pruebas automatizadas | Comprobar las reglas del negocio y la integración del sistema. |

## 7. Consideraciones

El proyecto se encuentra orientado al desarrollo de un
backend funcional dentro de un entorno académico.

Las pruebas realizadas permiten comprobar las funcionalidades
evaluadas, pero no representan una validación completa de
todos los escenarios de calidad.

Las evaluaciones formales de rendimiento y usabilidad
quedan pendientes.

## 8. Conclusión

La matriz de trazabilidad permite establecer una relación
entre los requisitos definidos inicialmente y las
funcionalidades desarrolladas en PatitaAgenda.

Durante la implementación se consideraron los casos de uso,
las reglas del negocio y los escenarios de calidad,
manteniendo la organización del sistema de acuerdo con
la arquitectura establecida.

Las pruebas realizadas permitieron comprobar el funcionamiento
general del backend e identificar oportunidades de mejora
para futuras etapas del proyecto.
