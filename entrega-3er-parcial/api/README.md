# Games Cars · API

Backend de la entrega del tercer parcial. Usa Express, TypeScript, TypeORM y MariaDB. La configuración de desarrollo utiliza el puerto 3000.

## Preparar la base de evaluación

Usa Node.js 26 con npm y una instancia de MariaDB para la evaluación. Desde la carpeta `api/`, importa el dump con una cuenta que pueda crear la base, sus tablas y su vista. Si tu cliente ya tiene configurada esa cuenta:

```bash
mariadb < ../base_datos/proyecto.sql
```

El SQL crea y selecciona `Car_2` (con guion bajo) y reemplaza las tablas que contiene. Impórtalo en una instancia nueva o de pruebas. Para la aplicación usa una cuenta propia con permisos de lectura, inserción, actualización y eliminación sobre esa base.

## Instalar e iniciar

Desde `api/`:

```bash
npm install
cp .env.example .env
```

En Windows puedes copiar el archivo con el explorador. En `.env` indica el host, puerto, usuario y contraseña de tu MariaDB. Conserva `DB_NAME=Car_2` y `PORT=3000` para usar la configuración incluida del frontend. Después ejecuta:

```bash
npm start
```

Al abrir `http://localhost:3000/` se muestra la lista de recursos. En `http://localhost:3000/api/games/todos` se consultan los videojuegos activos e inactivos, su categoría y sus autos. La categoría y el modelo de auto se muestran por nombre en Angular.

## Datos y comprobación

El dump incluye 5 videojuegos, 15 autos y 15 asociaciones auto–juego. `CAR` contiene los modelos; `GAME-CARS` conserva velocidad, aceleración, manejo, rareza y desbloqueo por juego. `GAMES-FEATURES` contiene características del videojuego. Las bajas desde la aplicación son lógicas.

Para comprobar que TypeScript compila:

```bash
npm run build
```

Mantén la API en ejecución mientras realizas la demostración del [frontend](../front/README.md).
