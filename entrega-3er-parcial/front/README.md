# Games Cars · Frontend

Integrante identificado en el repositorio: **oscaryebre-svg** (cuenta de GitHub).
Investigación y propuesta de interfaz: **Josue Eder Coyotzi Jiménez y equipo**, según el crédito del prototipo.

## Instalar y ejecutar

Primero completa las [instrucciones de la API](../api/README.md) y deja el backend en el puerto 3000. En otra terminal, desde la carpeta `front/`, con Node.js 26 y npm:

```bash
npm install
npm start
```

Abre `http://localhost:4200/`. La ruta inicial redirige a Videojuegos. Usa los enlaces para abrir Categorías, Autos, Pistas, Características y Estante. Angular envía las solicitudes a `/api`; el servidor de desarrollo las reenvía al backend mediante `proxy.conf.json`. No se necesita instalar Angular CLI globalmente.

## Demostración desde el navegador

1. En **Categorías**, crea una categoría de prueba. Comprueba que aparezca en la tabla, edita su nombre y guarda.
2. En **Videojuegos**, captura los campos marcados con asterisco y selecciona la nueva categoría. Pulsa **Agregar auto**, selecciona un modelo y captura sus atributos. Guarda y comprueba que la ficha muestre los nombres y valores.
3. Edita ese videojuego. Comprueba que se carguen la categoría, el auto y los atributos. Prueba **Cancelar** y luego guarda un cambio de precio o velocidad.
4. Desactiva el juego y comprueba que cambia a **Inactivo**. Reactívalo y comprueba el estado **Activo** sin recargar. Repite el cambio de estado en un catálogo.
5. En **Pistas** o **Características**, selecciona el videojuego por título al crear un registro. En **Estante**, consulta el resumen de los juegos activos.
6. En **Videojuegos**, busca por título o descripción y filtra por categoría. Cambia entre **Tarjetas** y **Tabla**: ambas vistas muestran la misma selección de la API. Las fichas detallan los atributos de los autos dentro de cada juego.

## Pruebas de Angular

Desde `front/`, compila la aplicación y ejecuta las pruebas unitarias sin modo interactivo:

```bash
npm run build
npm test -- --watch=false
```
