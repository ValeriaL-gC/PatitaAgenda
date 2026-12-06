
# Bitácora de desarrollo - PatitaAgenda

## Semana 1 - 26 de octubre de 2026

### Definición inicial del proyecto

- Nombre del sistema: PatitaAgenda.

- Integrantes:
  - Valeria García Cajas.
  - Shamir Delgado García.
  - Abigail Bailón García.

### Problema que resuelve

Busca solucionar las dificultades que se presentan al gestionar las citas veterinarias de manera manual, como la duplicación de reservas, los problemas para consultar horarios disponibles y la falta de organización en la agenda.

### Usuarios e interesados

- Propietarios de mascotas.
- Personal veterinario.
- Administrador.
- Dueño de la veterinaria.

### Alcance inicial

Se permitirá registrar propietarios y sus mascotas, consultar los servicios veterinarios disponibles, visualizar horarios y gestionar reservas de citas.

También se permitirá al personal veterinario administrar su agenda y registrar las atenciones realizadas.

Se incluirá la administración de servicios, precios y horarios, así como la consulta de reportes de atenciones y costos.

### Restricciones conocidas

- El sistema estará destinado inicialmente a un solo consultorio veterinario.
- Está permitida la atención de mascotas domésticas y exóticas.
- Se contará con un solo veterinario para la atención de las citas.
- Las acciones administrativas estarán disponibles únicamente para usuarios autorizados.
- Las reservas deberán respetar los horarios y la disponibilidad configurada.

### Preguntas por investigar

- ¿Qué información será necesaria para registrar a los propietarios y sus mascotas?
- ¿Cómo se determinará la disponibilidad de los horarios para las reservas?
- ¿Cómo se evitarán las reservas duplicadas cuando varios usuarios intenten reservar al mismo tiempo?
- ¿Qué permisos tendrá cada tipo de usuario?
- ¿Qué información deberán contener los reportes de atenciones y costos?
- ¿Cómo se gestionarán las modificaciones y cancelaciones de citas?

### Resultado

Se definió la propuesta inicial del proyecto, identificando la problemática, los usuarios, el alcance y las restricciones que deberán considerarse durante el desarrollo del sistema.

---

## Semana 5

### Lunes, 30 de noviembre de 2026

#### Inicio y planificación del desarrollo

Durante la clase de Arquitectura de Software, el ingeniero nos indicó que podíamos continuar con el desarrollo del proyecto, considerando los avances y documentos elaborados anteriormente.

Como equipo, retomamos la propuesta de PatitaAgenda y revisamos las funcionalidades que debía tener el sistema, considerando las necesidades de los usuarios y las restricciones establecidas desde el inicio.

#### Actividades

- Revisión de los avances anteriores del proyecto.
- Revisión de los requisitos y casos de uso.
- Organización de las actividades de desarrollo.
- Revisión de la arquitectura del sistema.
- Identificación de las funcionalidades principales.
- Consideración de las herramientas necesarias para la implementación.

#### Resultado

Se estableció una planificación general para continuar con el desarrollo de PatitaAgenda, tomando como referencia los conocimientos adquiridos durante las clases y las actividades anteriores.

---

### Miércoles, 2 de diciembre de 2026

#### Desarrollo del sistema

Se dio continuidad al desarrollo del proyecto, considerando las funcionalidades establecidas en el alcance inicial y la arquitectura planteada para el sistema.

El trabajo se orientó a la organización de los componentes del backend y a la implementación progresiva de las funcionalidades necesarias para la gestión de citas veterinarias.

#### Actividades

- Organización de la estructura del proyecto.
- Avances en la implementación del backend.
- Desarrollo de las funcionalidades principales del sistema.
- Consideración de las responsabilidades y permisos de los usuarios.
- Revisión de las reglas del negocio.
- Identificación de posibles problemas durante la implementación.
- Revisión de los avances obtenidos.

#### Resultado

Se avanzó en la construcción del sistema, procurando mantener una estructura organizada y acorde con la arquitectura establecida, con el propósito de facilitar su funcionamiento y mantenimiento.

---

### Viernes, 4 de diciembre de 2026

#### Integración y comprobación del sistema

Durante esta jornada se continuó trabajando en PatitaAgenda, enfocándonos en la integración de sus componentes y en la comprobación del funcionamiento de las funcionalidades implementadas.

Se realizaron diferentes pruebas para identificar posibles errores y verificar que el sistema respondiera de acuerdo con los requisitos establecidos.

#### Actividades

- Configuración del entorno de ejecución.
- Comprobación de la conexión con la base de datos.
- Pruebas de las principales funcionalidades del sistema.
- Revisión de los permisos de los usuarios.
- Identificación y solución de problemas encontrados durante las pruebas.
- Comprobación del funcionamiento de las notificaciones por correo electrónico.
- Ejecución de pruebas automatizadas.
- Actualización de la documentación del proyecto.

#### Dificultades encontradas

Durante el desarrollo y las pruebas se presentaron algunas dificultades relacionadas con la configuración del entorno y el envío de notificaciones por correo electrónico.

Se analizaron posibles alternativas y se realizaron ajustes en la implementación para mejorar el funcionamiento del sistema.

#### Resultado

Se comprobó el funcionamiento de las principales funcionalidades de PatitaAgenda en un entorno local y se realizaron los ajustes necesarios para continuar con la preparación de la entrega y exposición del proyecto.

### Sábado, 5 de diciembre de 2026

#### Reorganización por capas según el ejemplo del ingeniero

- Driver o necesidad: rúbrica del Criterio 2 (separación en capas y dependencias descendentes, flujos principales, contrato de API, pruebas) y casos de uso CU-01 a CU-04.
- Cambios: `src/index.js` se dividió en `src/server.js` y `src/app.js`; `application/{cuentas,catalogo,agenda,reportes,useCases,ports}.js` se sustituyeron por una clase por operación con `execute()` (más `VerificarTurno`, `VerificarHorario`, `ColaSerial`, `NotificarCitaService`); `presentation/http.js` se sustituyó por un controlador y un archivo de rutas por recurso, más `autenticar.js` y `validarEntrada.js`; `domain/rules.js` se dividió en `validaciones`, `cita`, `servicio`, `horario` y `usuario`; `persistence/mongo.js` y `adapters.js` se sustituyeron por un repositorio por entidad y `GmailNotificador.js`; `seed.js` pasó a `scripts/seed.js`. Se agregó `dotenv`.
- Código retirado tras comprobar que no se usaba: `solapan()` y `ESTADOS` (sin referencias); la llamada de notificación al modificar (el adaptador anterior la descartaba sin efecto).
- Rutas, contratos y reglas de negocio sin cambios. `docs/openapi.yaml` solo cambió su descripción; una prueba verifica que sus rutas coincidan con las registradas.
- Pruebas: los 19 escenarios previos (6 de dominio y 13 de aplicación) se conservaron y se adaptaron al nuevo montaje; se agregaron 4 pruebas HTTP. Resultado: 23 de 23 superadas sin MongoDB; integración con MongoDB real: 1 de 1; recorrido manual con MongoDB real (atender, reporte, modificar, horarios en conflicto, servicio inactivo, precio histórico): correcto.
- Pendientes: probar el envío real con Gmail API (requiere credenciales OAuth vigentes); rotar las credenciales de Gmail que se compartieron dentro del ZIP.

### Domingo, 6 de diciembre de 2026

#### Organización por casos de uso y correcciones de autorización

- Driver o necesidad: rúbrica del Criterio 2 (responsabilidades claras por capa, contrato coincidente con la implementación, pruebas) y casos de uso CU-01 a CU-08; escenario QA-03 (seguridad).
- Cambios en presentación: un `<CU>Controller.js` y un `<cu>Routes.js` por caso de uso (8 + 8) en lugar de uno por recurso; se mantienen `autenticar.js` y `validarEntrada.js`.
- Cambios en aplicación: 23 archivos pasaron a 11 (8 de servicios por caso de uso y 3 compartidos); las clases y sus métodos `execute()` no cambian. `ColaSerial`, `VerificarTurno` y `NotificarCitaService` siguen como archivos compartidos; `VerificarHorario` pasó al archivo de CU-04. `GET /api/citas` (CU-02 y CU-03) y `GET /api/servicios` (CU-04 y CU-08) conservan una sola ruta y un solo servicio.
- Dominio y persistencia: sin reorganización; `ROLES` se definió en `domain/usuario.js` y lo usa también el esquema de `UsuarioRepository`. `app.js` compone las capas por caso de uso.
- Autorización: se rechazan con 401 los tokens con un rol distinto de los cuatro definidos; el login compara contra un hash ficticio cuando el correo no existe; `scripts/seed.js` advierte que las cuentas tienen contraseña fija.
- Documentación: `docs/openapi.yaml` ahora declara solo las respuestas que cada operación devuelve y describe las limitaciones de autenticación; README, `trazabilidad.md` y la colección de Postman (seis solicitudes QA-03 nuevas de 401/403) se actualizaron. Rutas, contratos y reglas de negocio sin cambios.
- Pruebas: se conservaron las 23 existentes (solo cambiaron sus imports en `tests/application.test.js`) y se agregó `tests/permisos.test.js` (4 pruebas: matriz rol × endpoint, tokens inválidos, endpoints públicos y login sin revelar correos). Resultado de `npm test`, `npm run test:integracion` y Postman con las dependencias y MongoDB reales: pendiente de registrar.
- Pendientes: ejecutar y registrar esas pruebas; documentación de que los tokens no se revocan y de que no hay límite de intentos de login (ya incluida en README y OpenAPI; no se implementa).

---

---

## Conclusión de la semana 5

Durante esta semana se avanzó en la planificación, desarrollo, integración y comprobación del sistema PatitaAgenda.

Se aplicaron los conocimientos adquiridos en la asignatura de Arquitectura de Software, procurando mantener una adecuada organización de los componentes y una separación de responsabilidades dentro del sistema.

Las pruebas realizadas permitieron identificar dificultades, aplicar soluciones y comprobar el funcionamiento de las funcionalidades evaluadas.

Como actividades finales, se considera la revisión de la documentación, la preparación de la entrega y la organización de la exposición grupal.
