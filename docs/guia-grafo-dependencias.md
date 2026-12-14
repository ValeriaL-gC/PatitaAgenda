# Guía: generar y exportar el grafo de dependencias

Esta guía aplica al proyecto de reservas de la semana 6, tanto a la versión TypeScript como a la versión JavaScript. Los comandos están escritos para **PowerShell en Windows** y deben ejecutarse desde la carpeta raíz del proyecto (`starter-project-ts` o `starter-project-js`).

## 1. Qué herramientas se utilizan

- **dependency-cruiser** lee los imports del código fuente y produce la descripción del grafo en formato DOT. Ya está declarado como dependencia del proyecto.
- **Graphviz** lee el archivo DOT y lo dibuja/exporta como SVG, PNG o JPEG. Es una aplicación independiente; instalar paquetes npm del proyecto no instala Graphviz.
- El archivo `docs/dependency-graph.dot` es el texto fuente del grafo. Si se modifica el código y se quiere reflejar los cambios, hay que regenerarlo.

Las flechas indican dependencias de módulos: si `A -> B`, el módulo A importa o utiliza B. No representan necesariamente el orden de ejecución ni una comunicación bidireccional.

## 2. Instalar Graphviz en Windows

### Opción A: Windows Package Manager

Abre PowerShell y ejecuta:

```powershell
winget install graphviz
```

Acepta los acuerdos que muestre el instalador. Al terminar, cierra y vuelve a abrir PowerShell o la terminal integrada de VS Code para que se actualice el PATH.

### Opción B: instalador oficial

1. Ve a [Descargas oficiales de Graphviz](https://graphviz.org/download/).
2. En la sección Windows, descarga el instalador EXE adecuado para tu equipo (normalmente 64-bit).
3. Ejecuta el instalador y conserva la opción de agregar Graphviz al PATH, si aparece.
4. Cierra y vuelve a abrir la terminal.

Comprueba que Windows encuentra Graphviz:

```powershell
dot -V
```

Debe aparecer la versión de Graphviz. Si PowerShell indica que `dot` no se reconoce, revisa la solución de problemas al final de esta guía.

## 3. Preparar el proyecto

1. Abre PowerShell en la carpeta del proyecto. Por ejemplo:

   ```powershell
   cd "C:\ruta\a\Proyecto_Base_Semana_6_Modularidad\starter-project-ts"
   ```

   Para JavaScript, utiliza la carpeta `starter-project-js`.

2. Instala las dependencias del proyecto (incluye dependency-cruiser):

   ```powershell
   npm ci
   ```

3. Opcionalmente, verifica las reglas arquitectónicas configuradas en `.dependency-cruiser.cjs`:

   ```powershell
   npm run architecture:check
   ```

   Si el comando informa violaciones, revisa los imports y las reglas antes de generar el diagrama.

## 4. Generar el archivo DOT desde el código

Ejecuta desde la raíz del proyecto:

```powershell
npm run architecture:graph
```

El script está definido en `package.json` y ejecuta dependency-cruiser sobre `src`. El resultado se guarda en:

```text
docs/dependency-graph.dot
```

Puedes abrir el `.dot` con un editor de texto para revisar su contenido. Para regenerar la vista después de cambiar imports o archivos, vuelve a ejecutar el comando.

## 5. Exportar el DOT a SVG, PNG y JPEG

Con Graphviz instalado, ejecuta estos comandos desde la raíz del proyecto:

```powershell
dot -Tsvg docs/dependency-graph.dot -o docs/dependency-graph-graphviz.svg
dot -Tpng docs/dependency-graph.dot -o docs/dependency-graph-graphviz.png
dot -Tjpg docs/dependency-graph.dot -o docs/dependency-graph-graphviz.jpg
```

Graphviz escribe archivos vectoriales para SVG y de mapa de bits para PNG/JPEG. Si necesitas la extensión `.jpeg`, puedes usarla en la ruta de salida manteniendo el formato `jpg`:

```powershell
dot -Tjpg docs/dependency-graph.dot -o docs/dependency-graph-graphviz.jpeg
```

Para comprobar los formatos disponibles en tu instalación:

```powershell
dot -T?
```

SVG suele conservar mejor la nitidez al ampliar y es útil en diapositivas o páginas web. PNG funciona bien para insertar en documentos y presentaciones. JPEG también está disponible, aunque la compresión puede hacer que textos y líneas del diagrama se vean menos nítidos.

## 6. Abrir y actualizar el diagrama

1. Abre la carpeta `docs` del proyecto en el Explorador de archivos.
2. Abre `dependency-graph-graphviz.svg` en un navegador, o inserta el PNG/JPG en la presentación.
3. Si cambiaste el código, vuelve a ejecutar primero `npm run architecture:graph` y luego los comandos `dot` del formato que necesitas.

El archivo `docs/dependency-graph.svg` que ya existe en la versión TypeScript puede ser una ilustración preparada previamente. Los comandos de esta guía producen archivos con el sufijo `-graphviz` para distinguir la exportación directa de Graphviz y evitar sobrescribirlo.

## Solución de problemas

### `dot` no se reconoce como comando

- Cierra y vuelve a abrir PowerShell o VS Code después de instalar Graphviz.
- Comprueba que Graphviz quedó instalado y que su carpeta `bin` está en la variable de entorno PATH. Una ubicación común es `C:\Program Files\Graphviz\bin`, aunque puede variar según la versión.
- Si modificas el PATH manualmente, abre una terminal nueva y vuelve a ejecutar `dot -V`.

### `npm run architecture:graph` falla

- Confirma que estás en la raíz de `starter-project-ts` o `starter-project-js`, donde está `package.json`.
- Ejecuta `npm ci` y vuelve a intentar.
- Comprueba que `src` contiene los archivos de código y que no hay imports con rutas incorrectas.

### `dot` no puede abrir el archivo de entrada

- Confirma que ejecutaste antes `npm run architecture:graph`.
- Comprueba que existe `docs/dependency-graph.dot` y que la terminal sigue ubicada en la raíz del proyecto.

## Referencias oficiales

- [Descarga e instalación de Graphviz](https://graphviz.org/download/)
- [Uso de la línea de comandos de Graphviz](https://graphviz.org/doc/info/command.html)
- [Formatos de salida de Graphviz](https://graphviz.org/docs/outputs/)
