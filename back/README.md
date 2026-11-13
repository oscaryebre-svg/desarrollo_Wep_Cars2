# games-cars

API REST del catálogo de videojuegos **games-cars**, construida con **Node.js + Express + TypeScript + TypeORM** sobre la base de datos **`Car_2`** (MariaDB/MySQL).

El esquema tiene **8 tablas y una vista**, con la entidad principal `games`, cuatro catálogos (`GAME_CATEGORIES`, `TRACKS`, `FEATURES`, `CAR`) y **tres tablas intermedias N:M** (`GAME-TRACKS`, `GAME-FEATURES`, `GAME-CARS`). Incluye CRUD completo, borrado lógico (`Deleted-at`), restauración y búsquedas por campo en todos los catálogos. Las búsquedas reciben el criterio **en el body JSON de un `POST`**, no en la URL.

---

## Stack

| Pieza      | Versión | Uso                                  |
| ---------- | ------- | ------------------------------------ |
| Node.js    | 18+     | Runtime (probado con Node 26)        |
| Express    | 4.x     | Servidor HTTP                        |
| TypeScript | 6.0.3   | Todo el código de `src/` es `.ts`    |
| TypeORM    | 1.1.2   | Entidades, relaciones y repositorios |
| mysql2     | 3.x     | Driver de MySQL que usa TypeORM      |
| MariaDB    | 13.x    | Base de datos (compatible MySQL 8)   |

No queda código JavaScript en `src/`: la entrada es `src/app.ts` y los seis routers están migrados a TypeScript con repositorios de TypeORM.

## Estructura

```
games-cars/
├── bdDump.sql                  # Base Car_2 completa y poblada
├── package.json
├── tsconfig.json
├── src/
│   ├── app.ts                  # Express, montaje de rutas y arranque
│   ├── data-source.ts          # Conexión TypeORM y entidades
│   ├── entities/
│   │   ├── Category.ts         # GAME_CATEGORIES (catálogo)
│   │   ├── Game.ts             # games (entidad principal)
│   │   ├── Track.ts            # TRACKS (catálogo)
│   │   ├── Feature.ts          # FEATURES (catálogo)
│   │   ├── Car.ts              # CAR (catálogo)
│   │   ├── GameTrack.ts        # GAME-TRACKS (N:M games ↔ TRACKS)
│   │   ├── GameFeature.ts      # GAME-FEATURES (N:M games ↔ FEATURES)
│   │   ├── GameCar.ts          # GAME-CARS (N:M games ↔ CAR con atributos)
│   │   └── Estante.ts          # vista estante (solo lectura)
│   ├── routes/
│   │   ├── games.ts            # games + relaciones anidadas
│   │   ├── categories.ts
│   │   ├── tracks.ts
│   │   ├── features.ts
│   │   ├── cars.ts
│   │   └── estante.ts
│   └── utils/http.ts           # validación, ids, búsqueda y errores
├── pruebas/
│   ├── pruebas-api.sh          # 80 comprobaciones del API
│   ├── capturas.sh             # genera la transcripción de las evidencias
│   └── render_evidencias.py    # convierte esa transcripción en PNG
└── evidencias/                 # Capturas del API funcionando
```

## Relaciones TypeORM

| Relación            | Tipo                        | Dónde se declara                                             |
| ------------------- | --------------------------- | ------------------------------------------------------------ |
| `Category` → `Game` | `@OneToMany` / `@ManyToOne` | `Category.games` ↔ `Game.categoria`                          |
| `Game` ↔ `Track`    | N:M con entidad intermedia  | `Game.gameTracks` ↔ `GameTrack` ↔ `Track.gameTracks`         |
| `Game` ↔ `Feature`  | N:M con entidad intermedia  | `Game.gameFeatures` ↔ `GameFeature` ↔ `Feature.gameFeatures` |
| `Game` ↔ `Car`      | N:M con atributos propios   | `Game.gameCars` ↔ `GameCar` ↔ `Car.gameCars`                 |

`GameTrack` y `GameFeature` son entidades propias porque la tabla intermedia guarda su `Create-at` y su `Deleted-at`; `GameCar` además guarda `max-speed`, `Aceleration`, `handling`, `Rarity` y `Unlockable`. Las consultas cargan las relaciones con `find({ relations: ... })` y el router las aplana a `Categoria`, `tracks`, `features` y `cars`.

## Flujo de una petición

```text
Cliente (Postman/curl)
  → Express (src/app.ts, express.json)
  → Router del recurso (src/routes/games.ts)
  → Validación (src/utils/http.ts)
  → Repositorio/entidad TypeORM
  → MariaDB (Car_2)
  → JSON de respuesta
```

Ejemplo con `DELETE /api/games/1`:

1. Express recibe la petición y el router de `games` valida que `1` sea un id numérico.
2. El repositorio de `Game` actualiza `Deleted-at = NOW()`; no borra la fila.
3. MariaDB guarda la fecha y el router responde `200` con `{"id-game-car":1,"mensaje":"Juego eliminado logicamente"}`.
4. `GET /api/games` filtra con `Deleted-at IS NULL`, así que el juego desaparece del listado.
5. `PATCH /api/games/1/restaurar` vuelve a poner `Deleted-at = NULL` y el juego reaparece.

Lo mismo ocurre con los catálogos y con las tablas intermedias: `DELETE` marca `Deleted-at` en la fila correspondiente y `PATCH .../restaurar` la reactiva.

## Puesta en marcha

```bash
# 1) Crear y poblar la base de datos
mysql -u root -p < bdDump.sql

# 2) Instalar dependencias
npm install

# 3) Arrancar la API en http://localhost:3000
npm start
```

`npm start` ejecuta TypeScript directamente con `ts-node`. También existen:

```bash
npm run typecheck   # tsc --noEmit: comprueba tipos sin generar archivos
npm run build       # compila a dist/
npm run start:prod  # ejecuta dist/app.js
npm run dev         # recarga al guardar
```

La conexión por defecto es `localhost:3306`, usuario `root`, sin contraseña y base `Car_2`. Se puede cambiar sin editar código con variables de entorno: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` y `PORT`.

## Base de datos (`bdDump.sql`)

El dump crea la base `Car_2` y la deja poblada. Se importa de una sola pasada y sin errores, incluso con un usuario sin privilegios especiales (la vista no lleva `DEFINER`).

| Tabla / vista     | Filas | Contenido                                             |
| ----------------- | ----: | ----------------------------------------------------- |
| `games`           |     9 | Catálogo principal (6 activos y 3 con borrado lógico) |
| `GAME_CATEGORIES` |     2 | Categorías (1 activa y 1 con borrado lógico)          |
| `TRACKS`          |    30 | Catálogo de pistas                                    |
| `FEATURES`        |    25 | Catálogo de características                           |
| `GAME-TRACKS`     |    30 | Relación N:M `games` ↔ `TRACKS`                       |
| `GAME-FEATURES`   |    25 | Relación N:M `games` ↔ `FEATURES`                     |
| `CAR`             |    15 | Catálogo de autos                                     |
| `GAME-CARS`       |    15 | N:M `games` ↔ `CAR` con atributos por juego           |
| `estante` (vista) |     9 | JOIN `games` ⋈ `GAME_CATEGORIES` (la API muestra 6)   |

Los registros con `Deleted-at` no nulo se conservan a propósito: sirven para demostrar la restauración sin inventar datos.

El borrado es **lógico**: `DELETE` guarda `Deleted-at = NOW()` y `PATCH .../restaurar` lo vuelve a `NULL`. Las tablas `games`, `GAME_CATEGORIES`, `TRACKS` y `FEATURES` no usan `AUTO_INCREMENT`: su id se calcula con `MAX(columna) + 1` dentro de la misma transacción del `INSERT`. `CAR`, `GAME-TRACKS`, `GAME-FEATURES` y `GAME-CARS` sí usan `AUTO_INCREMENT`, así que su llave la genera MariaDB.

## Endpoints

Cada recurso expone el mismo esquema (salvo `estante`, de solo lectura):

| Método | Ruta                                | Descripción                              |
| ------ | ----------------------------------- | ---------------------------------------- |
| GET    | `/api/<recurso>`                    | Lista los activos (`Deleted-at IS NULL`) |
| GET    | `/api/<recurso>/todos`              | Lista incluyendo eliminados              |
| POST   | `/api/<recurso>/buscar/nombre`      | Búsqueda por nombre (criterio en body)   |
| POST   | `/api/<recurso>/buscar/descripcion` | Búsqueda por texto secundario (body)     |
| GET    | `/api/<recurso>/:id`                | Obtiene un registro                      |
| POST   | `/api/<recurso>`                    | Crea (HTTP 201)                          |
| PUT    | `/api/<recurso>/:id`                | Actualiza                                |
| DELETE | `/api/<recurso>/:id`                | Borrado lógico                           |
| PATCH  | `/api/<recurso>/:id/restaurar`      | Restaura un registro eliminado           |

Las búsquedas **no usan query string**. El criterio viaja en el body de un `POST`, porque un `GET` con body no es fiable en navegadores (`fetch` lo rechaza) y algunos proxies lo descartan:

```bash
curl -X POST http://localhost:3000/api/games/buscar/nombre \
  -H "Content-Type: application/json" \
  -d '{"q": "forza"}'
```

La ruta debe incluir el campo (`/buscar/nombre`, `/buscar/descripcion`, `/buscar/valor` o `/buscar/fabricante` según el recurso). Si se llama solo a `/api/<recurso>/buscar`, la API responde `404` con un mensaje que recuerda la ruta correcta y el body esperado. La búsqueda no crea nada: responde `200` con el arreglo de coincidencias.

| Recurso           | Tabla             | Búsqueda 1 (body `q`)              | Búsqueda 2 (body `q`)                  |
| ----------------- | ----------------- | ---------------------------------- | -------------------------------------- |
| `/api/games`      | `games`           | `Title` en `/buscar/nombre`        | `Desc` en `/buscar/descripcion`        |
| `/api/categories` | `GAME_CATEGORIES` | `Name` en `/buscar/nombre`         | —                                      |
| `/api/tracks`     | `TRACKS`          | `Track-name` en `/buscar/nombre`   | `Location` en `/buscar/descripcion`    |
| `/api/features`   | `FEATURES`        | `Feature-name` en `/buscar/nombre` | `Feature-value` en `/buscar/valor`     |
| `/api/cars`       | `CAR`             | `Car-name` en `/buscar/nombre`     | `Manufacturer` en `/buscar/fabricante` |
| `/api/estante`    | vista `estante`   | —                                  | —                                      |

`/api/estante` devuelve solo juegos activos, aunque la vista incluya los eliminados.

`/api/games` también expone las relaciones anidadas y la administración de las tres N:M:

| Método | Ruta                             | Descripción                                         |
| ------ | -------------------------------- | --------------------------------------------------- |
| GET    | `/api/games/:id/tracks`          | Pistas activas del juego                            |
| POST   | `/api/games/:id/tracks`          | Vincula una o varias pistas sin quitar las actuales |
| DELETE | `/api/games/:id/tracks/:trackId` | Desvincula (borrado lógico) una pista               |
| GET    | `/api/games/:id/features`        | Características activas del juego                   |
| POST   | `/api/games/:id/features`        | Vincula una o varias características                |
| DELETE | `/api/games/:id/features/:id`    | Desvincula una característica                       |
| GET    | `/api/games/:id/cars`            | Autos del juego con sus datos de `CAR`              |
| POST   | `/api/games/:id/cars`            | Vincula uno o varios autos                          |
| DELETE | `/api/games/:id/cars/:carId`     | Desvincula un auto                                  |

`POST` y `PUT` de `/api/games` aceptan los arreglos opcionales `tracks`, `features` y `cars`. Se guardan dentro de la misma transacción que el juego; en el `PUT`, los vínculos activos que no vienen en el body se dan de baja lógica. `tracks` y `features` aceptan ids (`[1, 2]`) o registros con su llave (`[{"Tracks-id": 1}]`); `cars` acepta ids o registros con atributos de `GAME-CARS` (`[{"Car-id": 1, "max-speed": 300, "Rarity": "Rara"}]`). Las respuestas de `GET /api/games` y `GET /api/games/:id` incluyen `tracks`, `features` y `cars`.

Si se envía un `Categori-id`, una pista o una característica inexistente o eliminada, la API responde `400` antes de escribir nada.

### Códigos de respuesta

| Código | Cuándo                                                                         |
| ------ | ------------------------------------------------------------------------------ |
| 200    | Consulta, búsqueda o actualización correcta                                    |
| 201    | Recurso creado                                                                 |
| 400    | Faltan campos obligatorios, `q` vacío, id no numérico o referencia inexistente |
| 404    | Recurso o ruta no encontrados                                                  |
| 500    | Error del servidor (el detalle queda en la consola)                            |

Los errores se responden en JSON con `{ "mensaje": "...", "codigo": "..." }` cuando el motor de base de datos entrega un código.

## Cómo probar el CRUD desde Insomnia o Postman

La URL base es `http://localhost:3000`. Para las peticiones con body, configura:

```text
Header: Content-Type: application/json
Body:   raw → JSON
```

### Operaciones sobre `games`

| Operación              | Método y URL                         | Body            | Respuesta            |
| ---------------------- | ------------------------------------ | --------------- | -------------------- |
| Listar activos         | `GET /api/games`                     | —               | `200` con arreglo    |
| Listar todos           | `GET /api/games/todos`               | —               | `200` con eliminados |
| Obtener uno            | `GET /api/games/1`                   | —               | `200` o `404`        |
| Crear                  | `POST /api/games`                    | JSON del juego  | `201`                |
| Actualizar             | `PUT /api/games/1`                   | JSON completo   | `200`                |
| Borrado lógico         | `DELETE /api/games/1`                | —               | `200`                |
| Restaurar              | `PATCH /api/games/1/restaurar`       | —               | `200`                |
| Buscar por nombre      | `POST /api/games/buscar/nombre`      | `{"q":"forza"}` | `200`                |
| Buscar por descripción | `POST /api/games/buscar/descripcion` | `{"q":"mundo"}` | `200`                |

### Paso a paso: crear un juego

1. Crea una petición **POST** a `http://localhost:3000/api/games`.
2. En **Body → JSON**, pega:

```json
{
  "Title": "Juego de prueba",
  "Desc": "Creado desde Insomnia",
  "Relace_date": "2026-10-25",
  "Price": 499,
  "Developer": "Equipo",
  "Publisher": "Equipo",
  "Rating": "E",
  "Platform": "PC",
  "Game_mode": "Individual",
  "Categori-id": 1
}
```

3. Pulsa **Send**. Debe responder `201` con `{"id-game-car": ...}`.
4. Usa ese id para las siguientes operaciones.

### Paso a paso: consultar, actualizar y borrar

```text
GET    /api/games              → lista los juegos activos
GET    /api/games/<id>         → consulta el juego creado
PUT    /api/games/<id>         → actualiza; envía todos los campos obligatorios
DELETE /api/games/<id>         → borrado lógico; deja de aparecer en GET /api/games
GET    /api/games/todos        → comprueba que sigue con Deleted-at
PATCH  /api/games/<id>/restaurar → lo reactiva
```

Para el `PUT`, reutiliza el mismo JSON del `POST` cambiando, por ejemplo, `Title` y `Price`.

### Buscar por campo

La búsqueda **no usa query string**. Es un `POST` con el criterio en el body:

```text
POST /api/games/buscar/nombre
Body: {"q":"forza"}
```

En Insomnia:

1. Método: `POST`.
2. URL: `http://localhost:3000/api/games/buscar/nombre`.
3. **Body → JSON**: `{"q":"forza"}`.
4. **Send** → `200` con los juegos que contienen “forza”.

### Relaciones N:M

```text
GET    /api/games/1/tracks       → pistas activas del juego 1
POST   /api/games/1/tracks       → body {"tracks":[3]} vincula la pista 3
DELETE /api/games/1/tracks/3     → desvincula la pista 3
```

Lo mismo con `/features` y `/cars`. Para `cars`, el body puede incluir atributos de `GAME-CARS`:

```json
{
  "cars": [
    { "Car-id": 1, "max-speed": 300, "Rarity": "Rara", "Unlockable": true }
  ]
}
```

### Cómo tomar la evidencia en Insomnia

1. Abre la petición y deja visibles **método, URL, body y respuesta**.
2. Pulsa **Send** y espera el código `200`/`201`.
3. Captura la ventana completa de Insomnia, no el workspace ni la lista de colecciones.
4. Guarda la imagen en `evidencias/` con un nombre descriptivo, por ejemplo `evidencia-8-insomnia-crud.png`.

Repite el proceso para `GET`, `POST`, `PUT`, `DELETE`, `PATCH` y una búsqueda. Así la evidencia muestra el flujo completo cliente → API → base de datos → JSON.

## Ejemplos

```bash
# Listado con el nombre de la categoría
curl http://localhost:3000/api/games
curl -X POST http://localhost:3000/api/games/buscar/nombre \
  -H "Content-Type: application/json" -d '{"q": "forza"}'

# Crear un juego vinculando una pista y una característica existentes
curl -X POST http://localhost:3000/api/games \
  -H "Content-Type: application/json" \
  -d '{
    "Title": "Juego de prueba",
    "Desc": "Creado desde la documentación",
    "Relace_date": "2026-10-25",
    "Price": 499,
    "Developer": "Equipo",
    "Publisher": "Equipo",
    "Rating": "E",
    "Platform": "PC",
    "Game_mode": "Individual",
    "Categori-id": 1,
    "tracks": [1, 2],
    "features": [1],
    "cars": [
      { "Car-id": 1, "max-speed": 300, "Rarity": "Rara", "Unlockable": true }
    ]
  }'

# Relaciones anidadas de un juego
curl http://localhost:3000/api/games/1
curl http://localhost:3000/api/games/1/tracks
curl http://localhost:3000/api/games/1/features
curl http://localhost:3000/api/games/1/cars

# CRUD del catálogo de pistas (ya no lleva id-game-car)
curl -X POST http://localhost:3000/api/tracks \
  -H "Content-Type: application/json" \
  -d '{"Track-name":"Circuito de prueba","Location":"Jalisco","Track-type":"Circuito","Length-km":5,"difficulty-level":"Media"}'

# Vincular y desvincular una pista del juego
curl -X POST http://localhost:3000/api/games/1/tracks \
  -H "Content-Type: application/json" -d '{"tracks": [3]}'
curl -X DELETE http://localhost:3000/api/games/1/tracks/3

# Actualizar (los campos obligatorios van completos)
curl -X PUT http://localhost:3000/api/games/10 \
  -H "Content-Type: application/json" \
  -d '{"Title":"Juego actualizado","Desc":"CRUD verificado","Relace_date":"2026-10-25","Price":599,"Developer":"Equipo","Publisher":"Equipo","Rating":"E","Platform":"PC","Game_mode":"Individual","Categori-id":1}'

# Borrado lógico y restauración
curl -X DELETE http://localhost:3000/api/games/10
curl -X PATCH  http://localhost:3000/api/games/10/restaurar

# Vista estante (solo lectura)
curl http://localhost:3000/api/estante
```

## Pruebas y evidencias

Con la API corriendo y la base recién importada:

```bash
bash pruebas/pruebas-api.sh
```

El script recorre los seis recursos y comprueba códigos HTTP, búsquedas `POST` con body, borrado lógico, restauración, relaciones anidadas y las tres N:M (`games` ↔ `TRACKS`, `games` ↔ `FEATURES`, `games` ↔ `CAR`): **80 comprobaciones**.

Con la misma base se regeneran las capturas:

```bash
SALIDA=/tmp/capturas bash pruebas/capturas.sh
python3 pruebas/render_evidencias.py /tmp/capturas evidencias
```

Las imágenes de `evidencias/` muestran respuestas reales de la API:

1. `evidencia-1-api-games.png` — estado del servicio y catálogo `games`.
2. `evidencia-2-crud-games.png` — POST, PUT, DELETE y PATCH sobre `games`.
3. `evidencia-3-crud-categories.png` — CRUD del catálogo `categories`.
4. `evidencia-4-crud-tracks-features.png` — CRUD de `tracks` y `features`.
5. `evidencia-5-vista-estante-validaciones.png` — vista `estante` y respuestas 400/404.
6. `evidencia-6-cars-nm.png` — CRUD de `cars` y relación N:M `games` ↔ `CAR`.
7. `evidencia-7-typescript-typeorm.png` — compilación de TypeScript y módulos del proyecto.
8. `evidencia-8-insomnia-busqueda.png` — Insomnia: `POST /api/games/buscar/nombre` con `{"q":"forza"}` y `200 OK`.
9. `evidencia-9-insomnia-listar-games.png` — Insomnia: `GET /api/games` con relaciones anidadas y `200 OK`.
10. `evidencia-10-insomnia-crear-game.png` — Insomnia: `POST /api/games` y `201 Created`.
11. `evidencia-11-insomnia-delete-game.png` — Insomnia: `DELETE /api/games/10` y `200 OK`.
12. `evidencia-12-insomnia-restaurar-game.png` — Insomnia: `PATCH /api/games/10/restaurar` y `200 OK`.
13. `evidencia-13-insomnia-actualizar-game.png` — Insomnia: `PUT /api/games/10` y `200 OK`.

Las imágenes 1–7 son transcripciones de terminal generadas por `pruebas/capturas.sh`; las imágenes 8–13 son capturas directas de Insomnia con método, URL, body y respuesta.

`evidencias/resumen-pruebas.txt` resume la importación del dump y las pruebas ejecutadas.
