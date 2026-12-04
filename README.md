# Proyecto integrador · Arquitectura de Software

## Semana 1: contexto y entorno base

### Propósito
Este repositorio comienza como una aplicación mínima en Javascript. Durante el semestre evolucionará por etapas: drivers, monolito en capas, modularidad, arquitectura hexagonal, gobernanza, contenedores, servicios, eventos y resiliencia.

### Requisitos
- Node.js LTS
- npm
- Git
- Cuenta de GitHub para quien creará el repositorio remoto

### Instalar y comprobar el proyecto
Abre una terminal en la carpeta `starter-project` y ejecuta:

```bash
npm install
npm run dev
npm test
npm run build
```

`npm install` crea `package-lock.json` cuando no existe. Inclúyelo en el commit inicial para que el equipo conserve la misma resolución de dependencias.

### Completar por el equipo
- Nombre del sistema: PatitaAgenda
- Integrantes: Valeria García Cajas, Shamir Delgado García y Abigail Bailón García 
- Problema que resuelve: Busca solucionar las dificultades que se presentan al gestionar las citas veterinarias de manera manual, como la duplicación de reservas, los problemas para consultar horarios disponibles y la falta de organización en la agenda. 
- Usuarios/interesados: propietarios de mascotas, personal veterinario, administrador y dueño de la veterinaria. 
- Alcance inicial: Se permitirá registrar propietarios y sus mascotas, consultar los servicios veterinarios disponibles, visualizar horarios y gestionar reservas de citas, también se permitirá al personal administar agendar y registrar las atenciones realizadas. Se incluirá la administración de servicios, precios y horarios, así como la consulta de reportes de atenciones y costos. 
- Restricciones conocidas: 
        .- El sistema estará destinado inicialmente para un solo consultorio veterinario. 
        .- Está permitido la atención de mascotas dosméticas y exótiocos. 
        .- Se contará con un solo veterinario para la atención de las citas. 
        .- Las acciones administrativas estarán disponibles únicamente para usuarios que esten autorizados. 
        .- Las reservas deberán respetar los horarios y la disponibilidad configurada. 
        
- Preguntas por investigar: 
        .- ¿Qué información será necesaria para registrar a los propietarios y sus mascotas?
        .- ¿Cómo se determinará la disponibilidad de los horarios para las reservas?
        .- ¿Cómo se evitarán las reservas duplicadas cuando varios usuarios intenten reservar al mismo tiempo?
        .- ¿Qué permisos tendrá cada tipo de usuario?
        .- ¿Qué información deberán contener los reportes de atenciones y costos?
        .- ¿Cómo se gestionarán las modificaciones y cancelaciones de citas?

### Estructura inicial
```text
src/index.ts
tests/index.test.ts
docs/bitacora.md
docs/contexto.md
docs/github.md
```

### Convenciones iniciales
- Usen commits descriptivos.
- No incluyan secretos, contraseñas, tokens ni archivos `.env` en el repositorio.
- No versionen `node_modules/` ni `dist/`; están excluidos en `.gitignore`.
- Documenten decisiones y cambios en `docs/bitacora.md`.
- El proyecto es didáctico: no incorporen datos personales reales.

### Publicar y compartir el repositorio
Sigan el paso a paso de [`docs/github.md`](docs/github.md) para inicializar Git, crear el repositorio remoto vacío, subir la rama `main` e invitar a los integrantes.

