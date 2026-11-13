import express from "express";
import type { NextFunction, Request, Response } from "express";

import { AppDataSource } from "./data-source";
import carsRoutes from "./routes/cars";
import categoriesRoutes from "./routes/categories";
import estanteRoutes from "./routes/estante";
import featuresRoutes from "./routes/features";
import gamesRoutes from "./routes/games";
import tracksRoutes from "./routes/tracks";

const app = express();
const PORT = Number(process.env.PORT ?? 3000);

app.use(express.json({ limit: "25mb" }));

// Permite que el Angular local (puerto 4200) consuma la API (puerto 3000).
const origenesPermitidos = new Set([
  process.env.CORS_ORIGIN ?? "http://localhost:4200",
  "http://127.0.0.1:4200",
]);
app.use((req, res, next) => {
  const origen = req.headers.origin;
  if (origen && origenesPermitidos.has(origen)) {
    res.setHeader("Access-Control-Allow-Origin", origen);
    res.setHeader("Vary", "Origin");
    res.setHeader(
      "Access-Control-Allow-Methods",
      "GET,POST,PUT,PATCH,DELETE,OPTIONS",
    );
    res.setHeader(
      "Access-Control-Allow-Headers",
      "Content-Type, Authorization",
    );
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.get("/", (_req, res) => {
  res.json({
    proyecto: "games-cars",
    descripcion:
      "API REST de catalogo de videojuegos con Express, TypeScript y TypeORM",
    recursos: [
      "/api/games",
      "/api/categories",
      "/api/tracks",
      "/api/features",
      "/api/cars",
      "/api/estante",
    ],
  });
});

// /api/<recurso>/buscar sin el campo caería en /:id y respondería
// "El id debe ser un numero entero". Se detecta antes para dar una ayuda.
app.use((req, res, next) => {
  if (/^\/api\/[^/]+\/buscar\/?$/.test(req.path)) {
    return res.status(404).json({
      mensaje:
        'Ruta de busqueda incompleta. Use /api/<recurso>/buscar/nombre o /api/<recurso>/buscar/descripcion y envie {"q":"texto"} en el body',
    });
  }

  next();
});

app.use("/api/games", gamesRoutes);
app.use("/api/categories", categoriesRoutes);
app.use("/api/tracks", tracksRoutes);
app.use("/api/features", featuresRoutes);
app.use("/api/cars", carsRoutes);
app.use("/api/estante", estanteRoutes);

// Rutas inexistentes: 404 en JSON (no HTML de Express).
app.use((_req, res) => {
  res.status(404).json({ mensaje: "Ruta no encontrada" });
});

// Errores que Express sí puede recibir (por ejemplo un JSON mal formado).
app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
  if ((error as { type?: string }).type === "entity.parse.failed") {
    return res.status(400).json({ mensaje: "El body no es un JSON valido" });
  }

  console.error("Error interno:", error);

  res.status(500).json({ mensaje: "Error interno del servidor" });
});

async function iniciar(): Promise<void> {
  try {
    await AppDataSource.initialize();
    console.log("Base de datos conectada");

    app.listen(PORT, () => {
      console.log(`Servidor ejecutandose en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("No se pudo conectar a la base de datos:", error);
    process.exitCode = 1;
  }
}

void iniciar();
